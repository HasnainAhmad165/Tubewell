// Bill history, saved in this browser (localStorage).
import { formatRs } from "./money";

const KEY = "tubewell-bill-history";

export const loadHistory = () => {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const store = (bills) =>
  localStorage.setItem(KEY, JSON.stringify(bills));

// Saving the same month + meter readings again replaces
// the old entry, so re-downloading never makes duplicates.
export const saveBill = (bill) => {
  const bills = loadHistory().filter(
    (item) =>
      !(
        item.month === bill.month &&
        item.meterFrom === bill.meterFrom &&
        item.meterTo === bill.meterTo
      )
  );
  const next = [bill, ...bills];
  store(next);
  return next;
};

export const deleteBill = (id) => {
  const next = loadHistory().filter((item) => item.id !== id);
  store(next);
  return next;
};

// "2026-12" -> "December 2026"
export const monthLabel = (month) => {
  const [year, m] = month.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

// [[month, bills], ...] newest month first
export const groupByMonth = (bills) =>
  Object.entries(
    bills.reduce((groups, bill) => {
      (groups[bill.month] ||= []).push(bill);
      return groups;
    }, {})
  ).sort(([a], [b]) => b.localeCompare(a));

const cell = (value) => {
  let text = String(value);
  // stop Excel from running a name as a formula
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const downloadCsv = (bills, filename) => {
  const rows = [
    ["Month", "Saved On", "Meter From", "Meter To", "Meter Units",
      "Total Bill", "Person", "Units", "Payable"],
  ];

  bills.forEach((bill) => {
    bill.people.forEach((person) => {
      rows.push([
        monthLabel(bill.month),
        new Date(bill.savedAt).toLocaleDateString(),
        bill.meterFrom,
        bill.meterTo,
        bill.meterUnits,
        formatRs(bill.totalBill),
        person.name,
        person.units,
        formatRs(person.payable),
      ]);
    });
  });

  // BOM so Excel shows Urdu names correctly
  const csv = "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
