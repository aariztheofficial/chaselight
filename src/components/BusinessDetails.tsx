import { BUSINESS } from '../config/business';

export default function BusinessDetails() {
  return (
    <address className="not-italic text-ink-soft">
      <p className="font-medium text-ink">{BUSINESS.appName}</p>
      <p>Founded by {BUSINESS.founderName}</p>
      <p>{BUSINESS.addressLines.join(', ')}</p>
      <p>
        Email: <a className="link" href={`mailto:${BUSINESS.contactEmail}`}>{BUSINESS.contactEmail}</a>
      </p>
    </address>
  );
}
