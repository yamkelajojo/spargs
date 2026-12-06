import { readFileSync } from 'node:fs';
import path from 'node:path';

import { linking } from '../linking';

const appJson = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../../app.json'), 'utf8'),
) as { expo: { scheme: string } };

describe('deep linking', () => {
  it('handles the scheme registered in app.json', () => {
    // app.json registers `spargs`, so a `cannacollective://` prefix means every
    // deep link built from the registered scheme falls through unhandled.
    expect(linking.prefixes).toContain(`${appJson.expo.scheme}://`);
  });

  it('uses the Spargs domain and never the retired Canna one', () => {
    expect(linking.prefixes).toContain('https://spargs.co.za');
    expect(JSON.stringify(linking)).not.toMatch(/cannacollective/i);
  });
});
