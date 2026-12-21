/** A decorative picture of the dashboard for the landing page. It is not interactive and uses sample numbers. */
export default function ProductPreview() {
  const R = 30;
  const C = 2 * Math.PI * R;
  const segs: [number, string][] = [[0.48, '#4C8DFF'], [0.16, '#FFC043'], [0.22, '#FF9A1F'], [0.14, '#FF6A13']];
  let off = 0;
  return (
    <div className="pv" aria-hidden="true">
      <div className="pv-side">
        <b>ChaseLight</b>
        <span className="pv-nav on">Dashboard</span>
        <span className="pv-nav">Invoices</span>
        <span className="pv-nav">Reminders</span>
        <span className="pv-nav">Clients</span>
        <span className="pv-nav">Settings</span>
      </div>
      <div className="pv-main">
        <div className="pv-top"><div><b>Dashboard</b><br /><small>Here's your payment overview</small></div><small>Sample data</small></div>
        <div className="pv-cards">
          <div className="pv-card"><small>Total unpaid</small><strong>$4,850</strong></div>
          <div className="pv-card"><small>Overdue</small><strong className="red">$2,500</strong></div>
          <div className="pv-card"><small>Overdue invoices</small><strong>3</strong></div>
          <div className="pv-card"><small>Paid this month</small><strong className="grn">$3,200</strong></div>
        </div>
        <div className="pv-row">
          <div className="pv-panel">
            <h4>Aging overview</h4>
            <div className="pv-donut">
              <svg width="96" height="96" viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)', flex: 'none' }}>
                <circle cx="40" cy="40" r={R} fill="none" stroke="#24242b" strokeWidth="10" />
                {segs.map(([f, c], i) => {
                  const len = f * C;
                  const el = <circle key={i} cx="40" cy="40" r={R} fill="none" stroke={c} strokeWidth="10" strokeDasharray={`${len - 1.5} ${C}`} strokeDashoffset={-off} />;
                  off += len;
                  return el;
                })}
              </svg>
              <div className="pv-legend">
                <div><span><i style={{ background: '#4C8DFF' }} />Current</span><b>$2,350</b></div>
                <div><span><i style={{ background: '#FFC043' }} />1-7 days</span><b>$800</b></div>
                <div><span><i style={{ background: '#FF9A1F' }} />8-14 days</span><b>$1,100</b></div>
                <div><span><i style={{ background: '#FF6A13' }} />15-30 days</span><b>$600</b></div>
              </div>
            </div>
          </div>
          <div className="pv-panel">
            <h4>Follow up today</h4>
            <div className="pv-item"><div>Bluebird Studio<span>25 days overdue</span></div><i className="pv-tag od">Remind</i></div>
            <div className="pv-item"><div>Northwind Co<span>12 days overdue</span></div><i className="pv-tag od">Remind</i></div>
            <div className="pv-item"><div>Alpha Media<span>3 days overdue</span></div><i className="pv-tag od">Remind</i></div>
          </div>
        </div>
      </div>
    </div>
  );
}
