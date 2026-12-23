import { useState } from "react";
import {
  deleteBill,
  downloadCsv,
  groupByMonth,
  loadHistory,
  monthLabel,
} from "./billHistory";
import { formatRs } from "./money";

function History() {
  const [bills, setBills] = useState(loadHistory);

  const remove = (id) => {
    if (!window.confirm("Delete this bill from history?")) return;
    try {
      setBills(deleteBill(id));
    } catch {
      alert("Unable to delete this bill.");
    }
  };

  return (
    <>
      <section className="page-header">
        <p className="eyebrow">RECORDS</p>
        <h1>Bill History</h1>
        <p className="subtitle">
          Saved bills, grouped by month. History is stored in this
          browser only, so download a copy as a backup.
        </p>
      </section>

      {bills.length === 0 ? (
        <div className="empty-state">
          <h3>No saved bills yet</h3>
          <p>Use "Save &amp; Download Receipt" on the Calculator.</p>
        </div>
      ) : (
        <>
          <button
            className="download-button history-all"
            onClick={() => downloadCsv(bills, "tubewell-history.csv")}
          >
            ↓ Download All History
          </button>

          {groupByMonth(bills).map(([month, items]) => (
            <section className="card" key={month}>
              <div className="section-heading">
                <div>
                  <h2>{monthLabel(month)}</h2>
                  <p>
                    {items.length} {items.length === 1 ? "bill" : "bills"} ·
                    Total payable{" "}
                    {formatRs(items.reduce((s, b) => s + b.totalPayable, 0))}
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() =>
                    downloadCsv(items, `tubewell-${month}.csv`)
                  }
                >
                  ↓ Download Month
                </button>
              </div>

              {items.map((bill) => (
                <details className="history-bill" key={bill.id}>
                  <summary>
                    {new Date(bill.savedAt).toLocaleDateString()} · Meter{" "}
                    {bill.meterFrom}–{bill.meterTo} · Bill{" "}
                    {formatRs(bill.totalBill)}
                  </summary>

                  <table>
                    <thead>
                      <tr>
                        <th>Person</th>
                        <th>Units</th>
                        <th>Payable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bill.people.map((person, i) => (
                        <tr key={i}>
                          <td>{person.name}</td>
                          <td>{person.units}</td>
                          <td>{formatRs(person.payable)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <button
                    className="secondary-button"
                    onClick={() => remove(bill.id)}
                  >
                    Delete
                  </button>
                </details>
              ))}
            </section>
          ))}
        </>
      )}
    </>
  );
}

export default History;
