/** HTTP route paths, relative to the API base URL. Shared by API controllers and web hooks. */
export const API_ROUTES = {
  health: 'health',
  accounts: 'accounts',
  imports: 'imports',
  importFiles: 'imports/files',
  netWorth: 'net-worth',
  fiPlan: 'fi-plan',
  fiPlanProjection: 'fi-plan/projection',
} as const;
