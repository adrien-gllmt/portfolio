import * as migration_20261215_225330_initial from './20261215_225330_initial';
import * as migration_20261215_231126_not_found_page from './20261215_231126_not_found_page';
import * as migration_20261218_195711_message_email_status from './20261218_195711_message_email_status';
import * as migration_20261219_213420_not_found_back_link from './20261219_213420_not_found_back_link';
import * as migration_20261220_101500_not_found_error_code from './20261220_101500_not_found_error_code';
import * as migration_20261220_121000_lists_soon from './20261220_121000_lists_soon';
import * as migration_20261220_203121_review_fixes from './20261220_203121_review_fixes';
import * as migration_20261221_003148_image_sizes from './20261221_003148_image_sizes';
import * as migration_20261221_165414_redirects from './20261221_165414_redirects';
import * as migration_20261222_230958_texts_review from './20261222_230958_texts_review';
import * as migration_20261223_203851_about_text_on_phones from './20261223_203851_about_text_on_phones';
import * as migration_20261230_145927_picture_viewer from './20261230_145927_picture_viewer';

export const migrations = [
  {
    up: migration_20261215_225330_initial.up,
    down: migration_20261215_225330_initial.down,
    name: '20261215_225330_initial',
  },
  {
    up: migration_20261215_231126_not_found_page.up,
    down: migration_20261215_231126_not_found_page.down,
    name: '20261215_231126_not_found_page',
  },
  {
    up: migration_20261218_195711_message_email_status.up,
    down: migration_20261218_195711_message_email_status.down,
    name: '20261218_195711_message_email_status',
  },
  {
    up: migration_20261219_213420_not_found_back_link.up,
    down: migration_20261219_213420_not_found_back_link.down,
    name: '20261219_213420_not_found_back_link',
  },
  {
    up: migration_20261220_101500_not_found_error_code.up,
    down: migration_20261220_101500_not_found_error_code.down,
    name: '20261220_101500_not_found_error_code',
  },
  {
    up: migration_20261220_121000_lists_soon.up,
    down: migration_20261220_121000_lists_soon.down,
    name: '20261220_121000_lists_soon',
  },
  {
    up: migration_20261220_203121_review_fixes.up,
    down: migration_20261220_203121_review_fixes.down,
    name: '20261220_203121_review_fixes',
  },
  {
    up: migration_20261221_003148_image_sizes.up,
    down: migration_20261221_003148_image_sizes.down,
    name: '20261221_003148_image_sizes',
  },
  {
    up: migration_20261221_165414_redirects.up,
    down: migration_20261221_165414_redirects.down,
    name: '20261221_165414_redirects',
  },
  {
    up: migration_20261222_230958_texts_review.up,
    down: migration_20261222_230958_texts_review.down,
    name: '20261222_230958_texts_review',
  },
  {
    up: migration_20261223_203851_about_text_on_phones.up,
    down: migration_20261223_203851_about_text_on_phones.down,
    name: '20261223_203851_about_text_on_phones',
  },
  {
    up: migration_20261230_145927_picture_viewer.up,
    down: migration_20261230_145927_picture_viewer.down,
    name: '20261230_145927_picture_viewer'
  },
];
