import { BUSINESS } from '../config/business';

export default function BusinessDetails() {
  return (
    <address className="not-italic text-ink-soft">
      <p className="font-medium text-ink">{BUSINESS.appName}</p>
      {BUSINESS.legalName && <p>Operated by {BUSINESS.legalName}</p>}
      <p>{BUSINESS.addressLines.join(', ')}</p>
      {BUSINESS.contactEmail ? (
        <p>
          Email:{' '}
          <a className="link" href={`mailto:${BUSINESS.contactEmail}`}>{BUSINESS.contactEmail}</a>
        </p>
      ) : null}
    </address>
  );
}
