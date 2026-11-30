import { localePath } from '@/i18n/paths';

import { callApi } from './http';
import { WaitlistProviderError, type WaitlistEntry, type WaitlistProvider } from './types';

const API = 'https://api.brevo.com/v3';

/** Brevo's double opt-in: its confirmation email template, and where its link lands. */
export type BrevoConfirmation = { templateId: number; siteUrl: string };

/**
 * Attributes must exist in Brevo first (docs/DEPLOY.md). The phone goes to our own PHONE
 * attribute: Brevo's built-in SMS one must be unique, and two people may share a number.
 *
 * With `confirmation`, a new signup is not added: Brevo emails a link, and the person joins the
 * list, with these details, only once they open it (double opt-in). Someone already on the list
 * is sent nothing.
 */
export class BrevoProvider implements WaitlistProvider {
  constructor(
    private readonly apiKey: string,
    private readonly listId: number,
    private readonly confirmation?: BrevoConfirmation,
  ) {}

  get confirms() {
    return Boolean(this.confirmation);
  }

  private attributes(entry: WaitlistEntry) {
    return {
      FULLNAME: entry.name,
      PHONE: entry.phone,
      ROLE: entry.role,
      CITY: entry.city,
      CLUB: entry.club,
      LOCALE: entry.locale,
      CONSENT_AT: entry.consentAt,
      SOURCE: entry.source,
    };
  }

  async subscribe(entry: WaitlistEntry): Promise<void> {
    if (this.confirmation) return this.askToConfirm(entry, this.confirmation);
    const headers = { 'api-key': this.apiKey };
    // updateEnabled is false so a stranger who knows an email cannot overwrite its details.
    const created = await callApi('brevo', `${API}/contacts`, {
      method: 'POST',
      headers,
      body: {
        email: entry.email,
        listIds: [this.listId],
        updateEnabled: false,
        attributes: this.attributes(entry),
      },
    });
    if (created.status >= 200 && created.status < 300) return;
    if (created.status !== 400 || created.body.code !== 'duplicate_parameter') {
      throw new WaitlistProviderError(
        `brevo: HTTP ${created.status} (${String(created.body.code)})`,
      );
    }

    // Known contact: make sure they are on this list. 400 means they already are.
    const added = await callApi('brevo', `${API}/contacts/lists/${this.listId}/contacts/add`, {
      method: 'POST',
      headers,
      body: { emails: [entry.email] },
    });
    if (added.status >= 300 && added.status !== 400) {
      throw new WaitlistProviderError(`brevo: list add HTTP ${added.status}`);
    }
  }

  private async askToConfirm(entry: WaitlistEntry, { templateId, siteUrl }: BrevoConfirmation) {
    const headers = { 'api-key': this.apiKey };
    // Already on the list: no second email (nobody can make us mail a member over and over)
    const known = await callApi('brevo', `${API}/contacts/${encodeURIComponent(entry.email)}`, {
      method: 'GET',
      headers,
    });
    if (known.status === 200) {
      const lists = Array.isArray(known.body.listIds) ? known.body.listIds : [];
      if (lists.includes(this.listId)) return;
    } else if (known.status !== 404) {
      throw new WaitlistProviderError(`brevo: lookup HTTP ${known.status}`);
    }

    const sent = await callApi('brevo', `${API}/contacts/doubleOptinConfirmation`, {
      method: 'POST',
      headers,
      body: {
        email: entry.email,
        includeListIds: [this.listId],
        templateId,
        redirectionUrl: `${siteUrl}${localePath(entry.locale, '/confirmed')}`,
        attributes: this.attributes(entry),
      },
    });
    if (sent.status >= 300) {
      throw new WaitlistProviderError(
        `brevo: confirmation HTTP ${sent.status} (${String(sent.body.code)})`,
      );
    }
  }
}
