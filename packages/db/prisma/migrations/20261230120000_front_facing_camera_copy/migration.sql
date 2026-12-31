-- Camera workouts now use one setup: phone facing the person.
-- Seed alone does not change production catalog rows.
UPDATE "challenges"
SET
  "instruction" = 'Prop your phone facing you so your whole body is in the frame: head to feet, both arms visible. Start your first push-up. Counting begins automatically. Video stays on this device.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'twenty-push-ups';

UPDATE "challenges"
SET
  "description" = 'Prop your phone facing you and hold a plank while the camera times it.',
  "instruction" = 'Prop your phone facing you so your face, shoulders, and arms are in the frame. Get into a plank; the timer runs while you hold it. Video stays on this device.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'sixty-second-plank';

UPDATE "challenges"
SET
  "description" = 'Prop your phone facing you and complete sit-ups counted on-device.',
  "instruction" = 'Prop your phone facing you so your face, shoulders, and torso are in the frame. Counting begins automatically. Video stays on this device.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'twenty-sit-ups';
