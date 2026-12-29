import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { decodeBody, type SkinnedPoints } from './body-mesh';
import { cameraAt, IMPACTS, poseAt, SET_SECONDS, withinSet } from './choreography';
import {
  FIGURE_FRAGMENT,
  FIGURE_VERTEX,
  FLOOR_FRAGMENT,
  FLOOR_VERTEX,
  MASK_FRAGMENT,
  MASK_VERTEX,
  THREAD_FRAGMENT,
  THREAD_VERTEX,
} from './shaders';
import { POSE_FLOATS, solvePose } from './skeleton';
import { frameStage, type StageSize } from './stage-framing';
import { createThreadHistory, THREAD_SAMPLES, THREAD_SLOTS, THREAD_STEP_SECONDS } from './threads';
import type { AthleteMoment } from './timeline';

/** Colours as #RRGGBB. */
export interface AthletePalette {
  /** Lines in shadow, and lines in full light. */
  shade: string;
  light: string;
  floor: string;
  accent: string;
  /** How strongly lines in shadow show. */
  shadeOpacity: number;
}

export interface AthleteRenderer {
  draw: (moment: AthleteMoment, palette: AthletePalette) => void;
  /** One frame with its threads already behind it, for a picture that will not move. */
  drawStill: (motionSeconds: number, palette: AthletePalette) => void;
  clear: () => void;
  /** Returns once the graphics thread has drawn everything sent to it. */
  waitUntilDrawn: () => void;
}

type GL = ExpoWebGLRenderingContext;

const CAMERA_DISTANCE = 4.9;
const LINE_THICKNESS = 0.0052;
/** Threads stay one pixel wide, so a smaller athlete needs fainter ones to match. */
const THREAD_OPACITY = 0.9;
/** The top of him is about this far above his pelvis when he stands. */
const HEAD_ABOVE_PELVIS = 1;
const FLOATS_PER_SAMPLE = 4;
const FLOAT_BYTES = 4;
const INDEX_BYTES = 2;

const FLOOR = { spacing: 0.115, columns: 44, rows: 34, rowPitch: 0.866 } as const;

function compile(gl: GL, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Could not create a shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`Shader did not compile: ${gl.getShaderInfoLog(shader) ?? 'no reason given'}`);
  }
  return shader;
}

/** Links a program and looks its names up once: on a phone each lookup waits for the graphics thread. */
function createProgram<Uniform extends string, Attribute extends string>(
  gl: GL,
  source: { vertex: string; fragment: string },
  names: { uniforms: readonly Uniform[]; attributes: readonly Attribute[] },
) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, source.vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, source.fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Program did not link: ${gl.getProgramInfoLog(program) ?? 'no reason given'}`);
  }
  return {
    program,
    uniforms: Object.fromEntries(
      names.uniforms.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as Record<Uniform, WebGLUniformLocation | null>,
    attributes: Object.fromEntries(
      names.attributes.map((name) => [name, gl.getAttribLocation(program, name)]),
    ) as Record<Attribute, number>,
  };
}

const CAMERA_UNIFORMS = ['uTarget', 'uView', 'uLens'] as const;
const SKIN_ATTRIBUTES = ['aPosition', 'aNormal', 'aBone', 'aWeight'] as const;

function createPrograms(gl: GL) {
  return {
    figure: createProgram(
      gl,
      { vertex: FIGURE_VERTEX, fragment: FIGURE_FRAGMENT },
      {
        uniforms: [
          ...CAMERA_UNIFORMS,
          'uBones',
          'uDust',
          'uShade',
          'uLight',
          'uAccent',
          'uInk',
          'uDustEdges',
        ],
        attributes: [...SKIN_ATTRIBUTES, 'aSeed'],
      },
    ),
    mask: createProgram(
      gl,
      { vertex: MASK_VERTEX, fragment: MASK_FRAGMENT },
      { uniforms: [...CAMERA_UNIFORMS, 'uBones', 'uDust'], attributes: SKIN_ATTRIBUTES },
    ),
    threads: createProgram(
      gl,
      { vertex: THREAD_VERTEX, fragment: THREAD_FRAGMENT },
      {
        uniforms: [...CAMERA_UNIFORMS, 'uRing', 'uColor', 'uTopEdge'],
        attributes: ['aSample', 'aSlot'],
      },
    ),
    floor: createProgram(
      gl,
      { vertex: FLOOR_VERTEX, fragment: FLOOR_FRAGMENT },
      {
        uniforms: [...CAMERA_UNIFORMS, 'uImpacts', 'uRest', 'uAccent', 'uBottomEdge'],
        attributes: ['aSpot'],
      },
    ),
  };
}

function createBuffer(gl: GL, target: number, data: ArrayBufferView, usage: number): WebGLBuffer {
  const buffer = gl.createBuffer();
  gl.bindBuffer(target, buffer);
  gl.bufferData(target, data, usage);
  return buffer;
}

/** A fixed, even scatter, so the dust falls the same way every time. */
function scatter(count: number): Float32Array {
  const values = new Float32Array(count);
  let state = 11;
  for (let index = 0; index < count; index += 1) {
    state = (state * 16_807) % 2_147_483_647;
    values[index] = state / 2_147_483_647;
  }
  return values;
}

function floorSpots(): Float32Array {
  const spots: number[] = [];
  for (let column = -FLOOR.columns; column <= FLOOR.columns; column += 1) {
    for (let row = -FLOOR.rows; row <= FLOOR.rows; row += 1) {
      const stagger = (row & 1) * 0.5;
      spots.push((column + stagger) * FLOOR.spacing, row * FLOOR.spacing * FLOOR.rowPitch);
    }
  }
  return new Float32Array(spots);
}

/** Joins each slot to the next, one group per slot, so the group across the ring's ends can be skipped. */
function threadIndex(threadCount: number): Uint16Array {
  const index = new Uint16Array(THREAD_SLOTS * threadCount * 2);
  let at = 0;
  for (let slot = 0; slot < THREAD_SLOTS; slot += 1) {
    const next = (slot + 1) % THREAD_SLOTS;
    for (let thread = 0; thread < threadCount; thread += 1) {
      index[at] = slot * threadCount + thread;
      index[at + 1] = next * threadCount + thread;
      at += 2;
    }
  }
  return index;
}

function slotNumbers(threadCount: number): Float32Array {
  return new Float32Array(THREAD_SLOTS * threadCount).map((_, index) =>
    Math.floor(index / threadCount),
  );
}

function toRgb(hex: string): [number, number, number] {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255;
  return [channel(1), channel(3), channel(5)];
}

/** Draws the athlete into a GL view. Throws if the phone cannot run the shaders. */
export function createAthleteRenderer(gl: GL, stage: StageSize): AthleteRenderer {
  const body = decodeBody();
  const programs = createPrograms(gl);
  const pixelRatio = gl.drawingBufferWidth / stage.width;
  const framing = frameStage(stage);
  const threadOpacity = THREAD_OPACITY * Math.min(1, framing.scale);

  const upload = (data: ArrayBufferView) => createBuffer(gl, gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const uploadSkin = (skin: SkinnedPoints) => ({
    aPosition: upload(skin.position),
    aNormal: upload(skin.normal),
    aBone: upload(skin.bone),
    aWeight: upload(skin.weight),
  });
  const lines = uploadSkin(body.lines.skin);
  const seeds = upload(scatter(body.lines.count));
  const mask = uploadSkin(body.mask.skin);
  const maskIndex = createBuffer(gl, gl.ELEMENT_ARRAY_BUFFER, body.mask.index, gl.STATIC_DRAW);
  const spots = floorSpots();
  const floor = upload(spots);
  const threadCount = body.threads.count;
  const threadSamples = createBuffer(
    gl,
    gl.ARRAY_BUFFER,
    new Float32Array(THREAD_SLOTS * threadCount * FLOATS_PER_SAMPLE),
    gl.DYNAMIC_DRAW,
  );
  const threadSlots = upload(slotNumbers(threadCount));
  const threadLines = createBuffer(
    gl,
    gl.ELEMENT_ARRAY_BUFFER,
    threadIndex(threadCount),
    gl.STATIC_DRAW,
  );
  const history = createThreadHistory(body.threads, (slot, samples) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, threadSamples);
    gl.bufferSubData(gl.ARRAY_BUFFER, slot * samples.length * FLOAT_BYTES, samples);
  });

  const bones = new Float32Array(POSE_FLOATS);
  const impacts = new Float32Array(IMPACTS.length * 3);
  /** Turns points from the top of the stage into pixel rows from the bottom. */
  const pixelRow = (y: number) => (stage.height - y) * pixelRatio;

  /** Runs one draw with only its own attributes switched on. */
  function withAttributes(
    attributes: readonly {
      location: number;
      buffer: WebGLBuffer;
      size: number;
      type: number;
      isNormalized?: boolean;
      stride?: number;
    }[],
    drawIt: () => void,
  ): void {
    for (const { location, buffer, size, type, isNormalized = false, stride = 0 } of attributes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, type, isNormalized, stride, 0);
    }
    drawIt();
    attributes.forEach(({ location }) => gl.disableVertexAttribArray(location));
  }

  const skinAttributes = (
    locations: Record<(typeof SKIN_ATTRIBUTES)[number], number>,
    buffers: ReturnType<typeof uploadSkin>,
  ) => [
    {
      location: locations.aPosition,
      buffer: buffers.aPosition,
      size: 3,
      type: gl.SHORT,
      isNormalized: true,
      stride: 8,
    },
    {
      location: locations.aNormal,
      buffer: buffers.aNormal,
      size: 3,
      type: gl.BYTE,
      isNormalized: true,
      stride: 4,
    },
    { location: locations.aBone, buffer: buffers.aBone, size: 4, type: gl.UNSIGNED_BYTE },
    {
      location: locations.aWeight,
      buffer: buffers.aWeight,
      size: 4,
      type: gl.UNSIGNED_BYTE,
      isNormalized: true,
    },
  ];

  function begin(): void {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  function draw(moment: AthleteMoment, palette: AthletePalette): void {
    const { motionSeconds, dust, driftSeconds, opacity } = moment;
    const shot = cameraAt(motionSeconds);
    const pose = poseAt(motionSeconds);
    const focalLength = shot.scale * framing.scale * CAMERA_DISTANCE;
    const accent = toRgb(palette.accent);
    solvePose(pose, bones);

    function aim({
      program,
      uniforms,
    }: {
      program: WebGLProgram;
      uniforms: Record<(typeof CAMERA_UNIFORMS)[number], WebGLUniformLocation | null>;
    }): void {
      gl.useProgram(program);
      gl.uniform3f(uniforms.uTarget, shot.x, shot.y, 0);
      gl.uniform3f(uniforms.uView, shot.turn, shot.tilt, CAMERA_DISTANCE);
      gl.uniform4f(
        uniforms.uLens,
        (2 * focalLength) / stage.width,
        (2 * focalLength) / stage.height,
        1 - (2 * framing.focusY) / stage.height,
        focalLength * pixelRatio,
      );
    }

    function pour({
      uniforms,
    }: {
      uniforms: Record<'uBones' | 'uDust', WebGLUniformLocation | null>;
    }): void {
      gl.uniform4fv(uniforms.uBones, bones);
      gl.uniform3f(uniforms.uDust, dust, driftSeconds, pose.pelvis[1] + HEAD_ABOVE_PELVIS);
    }

    begin();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    aim(programs.mask);
    pour(programs.mask);
    gl.colorMask(false, false, false, false);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, maskIndex);
    withAttributes(skinAttributes(programs.mask.attributes, mask), () =>
      gl.drawElements(gl.TRIANGLES, body.mask.indexCount, gl.UNSIGNED_SHORT, 0),
    );
    gl.colorMask(true, true, true, true);
    gl.depthMask(false);

    IMPACTS.forEach((impact, index) => {
      const since = withinSet(motionSeconds) - impact.at;
      // A ring from the end of one set is still spreading as the next begins.
      const seconds = since < -0.5 ? since + SET_SECONDS : since;
      impacts.set([impact.x, Math.max(0, seconds), impact.strength], index * 3);
    });
    aim(programs.floor);
    gl.uniform3fv(programs.floor.uniforms.uImpacts, impacts);
    gl.uniform3fv(programs.floor.uniforms.uRest, toRgb(palette.floor));
    gl.uniform3fv(programs.floor.uniforms.uAccent, accent);
    gl.uniform2f(
      programs.floor.uniforms.uBottomEdge,
      pixelRow(framing.floorFade.end),
      pixelRow(framing.floorFade.start),
    );
    withAttributes(
      [{ location: programs.floor.attributes.aSpot, buffer: floor, size: 2, type: gl.FLOAT }],
      () => gl.drawArrays(gl.POINTS, 0, spots.length / 2),
    );

    const { newestSlot, samplesSinceNewest } = history.advanceTo(motionSeconds);
    aim(programs.threads);
    gl.uniform3f(programs.threads.uniforms.uRing, newestSlot, THREAD_SLOTS, samplesSinceNewest);
    gl.uniform4f(programs.threads.uniforms.uColor, ...accent, threadOpacity * opacity);
    gl.uniform2f(
      programs.threads.uniforms.uTopEdge,
      pixelRow(framing.topFade.start),
      pixelRow(framing.topFade.end),
    );
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, threadLines);
    withAttributes(
      [
        {
          location: programs.threads.attributes.aSample,
          buffer: threadSamples,
          size: FLOATS_PER_SAMPLE,
          type: gl.FLOAT,
        },
        {
          location: programs.threads.attributes.aSlot,
          buffer: threadSlots,
          size: 1,
          type: gl.FLOAT,
        },
      ],
      () => {
        const drawSlots = (from: number, to: number) => {
          if (to > from) {
            gl.drawElements(
              gl.LINES,
              (to - from) * threadCount * 2,
              gl.UNSIGNED_SHORT,
              from * threadCount * 2 * INDEX_BYTES,
            );
          }
        };
        // The group after the newest slot would join it to the oldest.
        drawSlots(0, newestSlot);
        drawSlots(newestSlot + 1, THREAD_SLOTS);
      },
    );

    const { uniforms } = programs.figure;
    aim(programs.figure);
    pour(programs.figure);
    gl.uniform3fv(uniforms.uShade, toRgb(palette.shade));
    gl.uniform3fv(uniforms.uLight, toRgb(palette.light));
    gl.uniform3fv(uniforms.uAccent, accent);
    gl.uniform3f(uniforms.uInk, opacity, LINE_THICKNESS, palette.shadeOpacity);
    gl.uniform4f(
      uniforms.uDustEdges,
      pixelRow(framing.dustFade.end),
      pixelRow(framing.dustFade.start),
      pixelRow(framing.topFade.start),
      pixelRow(framing.topFade.end),
    );
    withAttributes(
      [
        ...skinAttributes(programs.figure.attributes, lines),
        { location: programs.figure.attributes.aSeed, buffer: seeds, size: 1, type: gl.FLOAT },
      ],
      () => gl.drawArrays(gl.POINTS, 0, body.lines.count),
    );
    gl.endFrameEXP();
  }

  return {
    draw,
    drawStill(motionSeconds, palette) {
      history.advanceTo(motionSeconds - THREAD_SAMPLES * THREAD_STEP_SECONDS);
      draw({ motionSeconds, dust: 0, driftSeconds: 0, opacity: 1 }, palette);
    },
    clear() {
      begin();
      gl.endFrameEXP();
    },
    waitUntilDrawn() {
      // Any call that reads back from the graphics thread waits for its queue to empty.
      gl.getError();
    },
  };
}
