// The whole design system's behavior in one file: liquid press, avatars, textareas, form fields, Select and Menu,
// tooltips, tabs, segmented controls, dialogs and headers. Everything on the page is enhanced on load; after adding new markup,
// call enhance(root). Helpers for your own code are re-exported below.
import { enhanceAll, setLoading, setSuccess } from './button/button.js';
import { enhanceAvatars } from './atoms/avatar.js';
import { enhanceForms } from './forms/forms.js';
import { enhanceFields, setError, clearError, validate } from './forms/field.js';
import { enhancePopovers } from './forms/popover.js';
import { enhanceSearch, attachSearch } from './forms/search.js';
import './messages/tooltip.js';
import './messages/alert.js';
import { showToast, hideToast } from './messages/toast.js';
import { enhanceTabs, selectTab } from './navigation/tabs.js';
import { enhanceSegmented } from './navigation/segmented.js';
import { openDialog, closeDialog } from './overlays/dialog.js';
import { enhanceHeaders } from './overlays/header.js';
import { animateStat } from './content/stat.js';
import { renderPagination, pageItems } from './navigation/pagination.js';
import { renderBarChart, renderLineChart } from './content/chart.js';

export function enhance(root = document) {
  enhanceAll(root); enhanceAvatars(root); enhanceForms(root); enhanceFields(root);
  enhancePopovers(root); enhanceTabs(root); enhanceSegmented(root); enhanceHeaders(root); enhanceSearch(root);
}
export { setLoading, setSuccess, setError, clearError, validate, showToast, hideToast, selectTab, openDialog, closeDialog, attachSearch, animateStat, renderPagination, pageItems, renderBarChart, renderLineChart };
