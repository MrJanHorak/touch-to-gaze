/** Languages with their own guide for setting up Send (docs/EMAIL-SETUP.<language>.md); the others get the English one. */
export const GUIDES: readonly string[] = ['de', 'es', 'fr'];
export const guideUrl = (language: string, reading: boolean): string =>
  `https://github.com/MrJanHorak/touch-to-gaze/blob/main/docs/EMAIL-SETUP${GUIDES.includes(language) ? `.${language}` : ''}.md${reading ? '#read' : ''}`;
