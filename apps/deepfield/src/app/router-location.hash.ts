import { RouterFeatures, withHashLocation } from '@angular/router';

/**
 * Hash URLs (#/missions/apollo-11) for hosts that cannot serve index.html for
 * every path, such as a claude.ai artifact. Used by the `artifact` build configuration.
 */
export const locationFeatures: RouterFeatures[] = [withHashLocation()];
