/**
 * HERMES WORKSPACE — Entry Point
 */

import { registerPages, initNavigationEvents, navigateTo } from './router.js';
import { renderWorkspacePage } from './pages/workspace.js';
import { renderTeamPage } from './pages/team.js';
import { renderMemoryPage } from './pages/memory.js';
import { renderApiPage } from './pages/api.js';
import { renderSystemPage } from './pages/system.js';

registerPages({
  workspace: renderWorkspacePage,
  team: renderTeamPage,
  memory: renderMemoryPage,
  api: renderApiPage,
  system: renderSystemPage,
});

document.addEventListener('DOMContentLoaded', () => {
  initNavigationEvents();
  navigateTo('workspace');
});
