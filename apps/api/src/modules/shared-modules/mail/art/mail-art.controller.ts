import { Controller, Get, Header, NotFoundException, Param, StreamableFile } from '@nestjs/common';
import { Public } from '@thallesp/nestjs-better-auth';
import { MAIL_ART_PATH, readMailArt } from './mail-art.js';

/** The pictures inside our emails. Open to anyone, because an email app is not signed in. */
@Controller(MAIL_ART_PATH)
export class MailArtController {
  @Public()
  @Get(':file')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  read(@Param('file') file: string): StreamableFile {
    const png = readMailArt(file);
    if (!png) {
      throw new NotFoundException();
    }
    return new StreamableFile(png, { type: 'image/png' });
  }
}
