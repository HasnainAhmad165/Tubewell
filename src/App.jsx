import { useMemo, useState } from "react";
import html2canvas from "html2canvas";
import { formatRs, roundUpToTen, toWholeRupees } from "./money";
import History from "./History";
import { currentMonth, monthLabel, saveBill } from "./billHistory";
import "./App.css";

const emptyPerson = {
  name: "",
  units: "",
};

const emptyDuration = {
  from: "",
  to: "",
};

// --------------------------------------------------
// DEFAULT FIXED PEOPLE
// These are pre-added every time the app resets,
// but can be freely deleted / edited like anyone else.
// --------------------------------------------------
const DEFAULT_PEOPLE_NAMES = [
  "شریف درکھان",
  "حق نواز عالم پوری",
  "ملک غلام حیدر",
  "غلام حیدر درکھان",
  "رفیق بڈی",
  "منیر",
  "رفیق",
  "مختیار موچی",
  "مہر جاوید",
  "ظفر حواری",
];

const createDefaultPeople = () =>
  DEFAULT_PEOPLE_NAMES.map((name, index) => ({
    id: Date.now() + index,
    name,
    units: 0,
    type: "normal",
    isDefault: true,
  }));

function App() {
  const [activePage, setActivePage] = useState("calculator");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Bill information
  const [meterFrom, setMeterFrom] = useState("");
  const [meterTo, setMeterTo] = useState("");
  const [totalBill, setTotalBill] = useState("");

  const [billMonth, setBillMonth] = useState(currentMonth);

  // People (pre-loaded with the default/fixed list)
  const [people, setPeople] = useState(() =>
    createDefaultPeople()
  );
  const [person, setPerson] = useState(emptyPerson);

  // Duration calculator
  const [durationName, setDurationName] = useState("");
  const [durations, setDurations] = useState([
    { ...emptyDuration },
  ]);

  // Touched fields - warnings only appear after interaction
  const [touched, setTouched] = useState({});

  // --------------------------------------------------
  // PRICE CALCULATION
  // --------------------------------------------------

  const totalMeterUnits = useMemo(() => {
    const from = Number(meterFrom);
    const to = Number(meterTo);

    if (
      meterFrom === "" ||
      meterTo === "" ||
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      to < from
    ) {
      return 0;
    }

    return to - from;
  }, [meterFrom, meterTo]);

  const pricePerUnit = useMemo(() => {
    const bill = Number(totalBill);

    if (
      totalMeterUnits <= 0 ||
      !Number.isFinite(bill) ||
      bill < 0
    ) {
      return 0;
    }

    return bill / totalMeterUnits;
  }, [totalMeterUnits, totalBill]);

  // --------------------------------------------------
  // PAYABLE AMOUNT (used by every screen and the receipt)
  // --------------------------------------------------

  // Multiplies before dividing, so the exact rate is used and
  // only the final amount is rounded.
  const getPayable = (units) =>
    totalMeterUnits > 0 && pricePerUnit > 0
      ? roundUpToTen(
        (units * Number(totalBill)) / totalMeterUnits
      )
      : 0;

  // --------------------------------------------------
  // NORMAL PERSON
  // --------------------------------------------------

  const personUnits = Number(person.units) || 0;

  const personPayable = getPayable(personUnits);

  // NOTE: payable is now always derived from pricePerUnit,
  // so it automatically stays correct if the bill/meter
  // readings change after people have already been added.
  const totalPeopleUnits = people.reduce(
    (sum, item) => sum + item.units,
    0
  );

  const totalPayable = people.reduce(
    (sum, item) => sum + getPayable(item.units),
    0
  );

  // --------------------------------------------------
  // VALIDATION HELPERS
  // --------------------------------------------------

  const positiveNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0;
  };

  const markTouched = (field) => {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }));
  };

  // --------------------------------------------------
  // ADD NORMAL PERSON
  // --------------------------------------------------

  const addPerson = () => {
    setTouched((prev) => ({
      ...prev,
      personName: true,
      personUnits: true,
    }));

    const name = person.name.trim();

    if (!name || !positiveNumber(person.units)) {
      return;
    }

    const units = Number(person.units);

    const newPerson = {
      id: Date.now(),
      name,
      units,
      type: "normal",
    };

    setPeople((prev) => [...prev, newPerson]);
    setPerson(emptyPerson);

    setTouched((prev) => ({
      ...prev,
      personName: false,
      personUnits: false,
    }));
  };

  // --------------------------------------------------
  // DELETE PERSON (works for default and added people)
  // --------------------------------------------------

  const removePerson = (id) => {
    setPeople((prev) =>
      prev.filter((item) => item.id !== id)
    );
  };

  // --------------------------------------------------
  // EDIT UNITS DIRECTLY ON A PERSON CARD
  // --------------------------------------------------

  const updatePersonUnits = (id, value) => {
    setPeople((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
            ...item,
            units: value === "" ? 0 : Number(value),
            // once edited manually, it no longer
            // represents a set of durations
            type:
              item.type === "duration"
                ? "duration"
                : "normal",
          }
          : item
      )
    );
  };

  // --------------------------------------------------
  // ADD BACK ALL DEFAULT PEOPLE (if some were deleted)
  // --------------------------------------------------

  const restoreDefaultPeople = () => {
    setPeople((prev) => {
      const existingNames = new Set(
        prev.map((item) => item.name)
      );

      const missing = createDefaultPeople().filter(
        (item) => !existingNames.has(item.name)
      );

      return [...missing, ...prev];
    });
  };

  // --------------------------------------------------
  // DURATION CALCULATOR
  // --------------------------------------------------

  const getDurationUnits = (duration) => {
    const from = Number(duration.from);
    const to = Number(duration.to);

    if (
      duration.from === "" ||
      duration.to === "" ||
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      from < 0 ||
      to < 0 ||
      to < from
    ) {
      return 0;
    }

    return to - from;
  };

  const durationTotalUnits = durations.reduce(
    (sum, duration) =>
      sum + getDurationUnits(duration),
    0
  );

  const durationPayable = getPayable(durationTotalUnits);

  const updateDuration = (index, field, value) => {
    setDurations((prev) =>
      prev.map((duration, i) =>
        i === index
          ? {
            ...duration,
            [field]: value,
          }
          : duration
      )
    );
  };

  const addDuration = () => {
    setDurations((prev) => [
      ...prev,
      {
        from: "",
        to: "",
      },
    ]);
  };

  const removeDuration = (index) => {
    if (durations.length === 1) return;

    setDurations((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // --------------------------------------------------
  // ADD DURATION PERSON TO PEOPLE
  // --------------------------------------------------

  const addDurationPerson = () => {
    setTouched((prev) => ({
      ...prev,
      durationName: true,
    }));

    const name = durationName.trim();

    const validDurations = durations.filter(
      (duration) => {
        if (
          duration.from === "" ||
          duration.to === ""
        ) {
          return false;
        }

        const from = Number(duration.from);
        const to = Number(duration.to);

        return (
          Number.isFinite(from) &&
          Number.isFinite(to) &&
          from >= 0 &&
          to >= 0 &&
          to >= from
        );
      }
    );

    if (!name) return;

    if (validDurations.length === 0) return;

    const totalUnits = validDurations.reduce(
      (sum, duration) =>
        sum + getDurationUnits(duration),
      0
    );

    if (totalUnits <= 0) return;

    const newPerson = {
      id: Date.now(),
      name,
      units: totalUnits,
      type: "duration",
      durations: validDurations,
    };

    setPeople((prev) => [...prev, newPerson]);

    setDurationName("");
    setDurations([{ ...emptyDuration }]);

    setTouched((prev) => ({
      ...prev,
      durationName: false,
    }));

    setActivePage("calculator");
    setMobileMenu(false);
  };

  // --------------------------------------------------
  // RESET
  // --------------------------------------------------

  const resetAll = () => {
    setMeterFrom("");
    setMeterTo("");
    setTotalBill("");

    // Reset brings back the fixed default people list
    setPeople(createDefaultPeople());
    setPerson(emptyPerson);

    setDurationName("");
    setDurations([{ ...emptyDuration }]);

    setTouched({});
    setBillMonth(currentMonth());
  };

  // --------------------------------------------------
  // DOWNLOAD COMPLETE RECEIPT
  // --------------------------------------------------

  const downloadReceipt = async () => {
    if (people.length === 0) {
      alert("Please add at least one person first.");
      return;
    }

    if (totalMeterUnits <= 0 || totalBill === "" || pricePerUnit <= 0) {
      alert("Please enter the meter readings and total bill first.");
      return;
    }

    try {
      saveBill({
        id: Date.now(),
        month: billMonth || currentMonth(),
        savedAt: new Date().toISOString(),
        meterFrom: Number(meterFrom),
        meterTo: Number(meterTo),
        meterUnits: totalMeterUnits,
        totalBill: roundUpToTen(Number(totalBill)),
        totalPayable,
        people: people.map((item) => ({
          name: item.name,
          units: item.units,
          payable: getPayable(item.units),
        })),
      });
    } catch (error) {
      console.error(error);
      alert("Could not save to history. The receipt will still download.");
    }

    const receipt = document.getElementById(
      "complete-receipt"
    );

    if (!receipt) return;

    try {
      const canvas = await html2canvas(receipt, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
      });

      const link = document.createElement("a");

      link.download = `tubewell-receipt-${new Date()
        .toISOString()
        .slice(0, 10)}.png`;

      link.href = canvas.toDataURL("image/png");

      link.click();
    } catch (error) {
      console.error(error);
      alert(
        "Unable to download receipt. Please try again."
      );
    }
  };

  // --------------------------------------------------
  // INPUT WHEEL PROTECTION
  // --------------------------------------------------

  const preventWheelChange = (event) => {
    event.currentTarget.blur();
  };

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const navigate = (page) => {
    setActivePage(page);
    setMobileMenu(false);
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="app">

      {/* NAVBAR */}
      <header className="navbar">
        <div className="nav-inner">

          <button
            className="brand"
            onClick={() => navigate("calculator")}
          >
            <span className="brand-icon">💧</span>
            <span>Tubewell</span>
          </button>

          <button
            className="hamburger"
            onClick={() =>
              setMobileMenu((prev) => !prev)
            }
            aria-label="Toggle menu"
            aria-expanded={mobileMenu}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <nav
            className={`nav-links ${mobileMenu ? "open" : ""
              }`}
          >
            <button
              className={
                activePage === "calculator"
                  ? "nav-link active"
                  : "nav-link"
              }
              onClick={() => navigate("calculator")}
            >
              Calculator
            </button>

            <button
              className={
                activePage === "duration"
                  ? "nav-link active"
                  : "nav-link"
              }
              onClick={() => navigate("duration")}
            >
              Duration Calculator
            </button>

            <button
              className={
                activePage === "history"
                  ? "nav-link active"
                  : "nav-link"
              }
              onClick={() => navigate("history")}
            >
              History
            </button>
          </nav>
        </div>
      </header>

      {/* MAIN */}
      <main className="container">

        {activePage === "calculator" && (
          <>
            {/* PAGE HEADER */}
            <section className="page-header">
              <div>
                <p className="eyebrow">
                  TUBEWELL BILLING
                </p>

                <h1>Bill Calculator</h1>

                <p className="subtitle">
                  Calculate unit price and manage
                  everyone's tubewell consumption.
                </p>
              </div>
            </section>

            {/* BILL SETUP */}
            <section className="card bill-card">
              <div className="section-heading">
                <div>
                  <h2>Bill Information</h2>
                  <p>
                    Enter the meter readings and total
                    electricity bill.
                  </p>
                </div>
              </div>

              <div className="form-grid three">

                <div className="field">
                  <label>Starting Meter Reading</label>

                  <input
                    type="number"
                    min="0"
                    value={meterFrom}
                    onChange={(e) => {
                      setMeterFrom(e.target.value);
                      markTouched("meterFrom");
                    }}
                    onWheel={preventWheelChange}
                    placeholder="12500"
                  />

                  {touched.meterFrom &&
                    meterFrom === "" && (
                      <span className="error">
                        Starting reading is required.
                      </span>
                    )}

                  {touched.meterFrom &&
                    meterFrom !== "" &&
                    !positiveNumber(meterFrom) && (
                      <span className="error">
                        Enter a valid reading.
                      </span>
                    )}
                </div>

                <div className="field">
                  <label>Ending Meter Reading</label>

                  <input
                    type="number"
                    min="0"
                    value={meterTo}
                    onChange={(e) => {
                      setMeterTo(e.target.value);
                      markTouched("meterTo");
                    }}
                    onWheel={preventWheelChange}
                    placeholder="12650"
                  />

                  {touched.meterTo &&
                    meterTo === "" && (
                      <span className="error">
                        Ending reading is required.
                      </span>
                    )}

                  {touched.meterTo &&
                    meterTo !== "" &&
                    Number(meterTo) < Number(meterFrom) && (
                      <span className="error">
                        Ending reading cannot be less than
                        starting reading.
                      </span>
                    )}
                </div>

                <div className="field">
                  <label>Total Bill (Rs.)</label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={totalBill}
                    onChange={(e) => {
                      setTotalBill(e.target.value);
                      markTouched("totalBill");
                    }}
                    onWheel={preventWheelChange}
                    onBlur={() => {
                      // whole rupees only: decimals round up
                      if (totalBill !== "") {
                        setTotalBill(
                          String(toWholeRupees(Number(totalBill)))
                        );
                      }
                    }}
                    placeholder="5000"
                  />

                  {touched.totalBill &&
                    totalBill === "" && (
                      <span className="error">
                        Total bill is required.
                      </span>
                    )}

                  {touched.totalBill &&
                    totalBill !== "" &&
                    Number(totalBill) < 0 && (
                      <span className="error">
                        Bill cannot be negative.
                      </span>
                    )}
                </div>
              </div>

              <div className="field duration-name" style={{ marginTop: 18 }}>
                <label>Bill Month</label>
                <input
                  type="month"
                  value={billMonth}
                  onChange={(e) => setBillMonth(e.target.value)}
                />
              </div>

              <div className="bill-summary">
                <div>
                  <span>Units</span>
                  <strong>
                    {totalMeterUnits.toLocaleString()}
                  </strong>
                </div>

                <div>
                  <span>Price Per Unit</span>
                  <strong>
                    {formatRs(toWholeRupees(pricePerUnit))}
                  </strong>
                </div>
              </div>
            </section>

            {/* ADD PERSON */}
            <section className="card">
              <div className="section-heading">
                <div>
                  <h2>Add Person</h2>
                  <p>
                    Enter the person's total consumed
                    units.
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={() => navigate("duration")}
                >
                  + Multiple Durations
                </button>
              </div>

              <div className="person-form">

                <div className="field">
                  <label>Person Name</label>

                  <input
                    type="text"
                    value={person.name}
                    onChange={(e) => {
                      setPerson({
                        ...person,
                        name: e.target.value,
                      });

                      markTouched("personName");
                    }}
                    placeholder="Person name"
                  />

                  {touched.personName &&
                    !person.name.trim() && (
                      <span className="error">
                        Name is required.
                      </span>
                    )}
                </div>

                <div className="field">
                  <label>Units Consumed</label>

                  <input
                    type="number"
                    min="0"
                    value={person.units}
                    onChange={(e) => {
                      setPerson({
                        ...person,
                        units: e.target.value,
                      });

                      markTouched("personUnits");
                    }}
                    onWheel={preventWheelChange}
                    placeholder="350"
                  />

                  {touched.personUnits &&
                    person.units === "" && (
                      <span className="error">
                        Units are required.
                      </span>
                    )}

                  {touched.personUnits &&
                    person.units !== "" &&
                    Number(person.units) < 0 && (
                      <span className="error">
                        Units cannot be negative.
                      </span>
                    )}
                </div>

                <div className="calculation-box">
                  <span>Payable</span>

                  <strong>
                    {formatRs(personPayable)}
                  </strong>
                </div>

                <button
                  className="primary-button"
                  onClick={addPerson}
                >
                  + Add Person
                </button>
              </div>
            </section>

            {/* PEOPLE */}
            <section className="people-section">

              <div className="section-heading people-heading">
                <div>
                  <h2>People</h2>
                  <p>
                    {people.length}{" "}
                    {people.length === 1
                      ? "person"
                      : "people"}{" "}
                    added
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={restoreDefaultPeople}
                >
                  ↺ Restore Defaults
                </button>
              </div>

              {people.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">👤</div>

                  <h3>No people added yet</h3>

                  <p>
                    Add a person above or use the
                    Duration Calculator for multiple
                    usage periods.
                  </p>
                </div>
              ) : (
                <div className="people-list">
                  {people.map((item, index) => {
                    const payable =
                      getPayable(item.units);

                    return (
                      <div
                        className="person-card"
                        key={item.id}
                      >
                        <div className="person-number">
                          {index + 1}
                        </div>

                        <div className="person-info">
                          <h3>{item.name}</h3>

                          <span>
                            {item.type === "duration"
                              ? "Multiple durations"
                              : item.isDefault
                                ? "Default person"
                                : "Direct entry"}
                          </span>
                        </div>

                        <div className="person-stat">
                          <span>Consumption</span>

                          <input
                            type="number"
                            placeholder="20"
                            className="person-units-input"
                            value={item.units === 0 ? "" : item.units}
                            onChange={(e) =>
                              updatePersonUnits(
                                item.id,
                                e.target.value
                              )
                            }
                            onWheel={preventWheelChange}
                          />
                        </div>

                        <div className="person-payable">
                          <span>Payable</span>
                          <strong>
                            {formatRs(payable)}
                          </strong>
                        </div>

                        <button
                          className="delete-button"
                          onClick={() =>
                            removePerson(item.id)
                          }
                          aria-label={`Remove ${item.name}`}
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* TOTAL */}
            <section className="total-card">
              <div>
                <span>Total Consumption</span>
                <strong>
                  {totalPeopleUnits.toLocaleString()} Units
                </strong>
              </div>

              <div>
                <span>Total Payable</span>
                <strong>
                  {formatRs(totalPayable)}
                </strong>
              </div>

              <div className="total-actions">
                <button
                  className="download-button"
                  onClick={downloadReceipt}
                  disabled={people.length === 0}
                >
                  ↓ Save &amp; Download Receipt
                </button>

                <button
                  className="reset-button"
                  onClick={resetAll}
                >
                  Reset
                </button>
              </div>
            </section>
          </>
        )}

        {/* --------------------------------------------------
            DURATION PAGE
        -------------------------------------------------- */}

        {activePage === "duration" && (
          <>
            <section className="page-header">
              <div>
                <p className="eyebrow">
                  MULTIPLE USAGE
                </p>

                <h1>Duration Calculator</h1>

                <p className="subtitle">
                  Calculate total consumption when one
                  person used the tubewell more than once.
                </p>
              </div>
            </section>

            {/* NAME */}
            <section className="card">
              <div className="section-heading">
                <div>
                  <h2>Person Information</h2>
                  <p>
                    Enter the person who has multiple
                    usage durations.
                  </p>
                </div>
              </div>

              <div className="field duration-name">
                <label>Person Name</label>

                <input
                  type="text"
                  value={durationName}
                  onChange={(e) => {
                    setDurationName(e.target.value);
                    markTouched("durationName");
                  }}
                  placeholder="Person name"
                />

                {touched.durationName &&
                  !durationName.trim() && (
                    <span className="error">
                      Name is required.
                    </span>
                  )}
              </div>
            </section>

            {/* DURATIONS */}
            <section className="card">
              <div className="section-heading">
                <div>
                  <h2>Usage Durations</h2>
                  <p>
                    Enter From and To meter readings
                    for every time the person used the
                    tubewell.
                  </p>
                </div>
              </div>

              <div className="duration-list">
                {durations.map(
                  (duration, index) => {
                    const units =
                      getDurationUnits(duration);

                    const hasFrom =
                      duration.from !== "";

                    const hasTo =
                      duration.to !== "";

                    const invalid =
                      hasFrom &&
                      hasTo &&
                      Number(duration.to) <
                      Number(duration.from);

                    return (
                      <div
                        className="duration-row"
                        key={index}
                      >
                        <div className="duration-number">
                          {index + 1}
                        </div>

                        <div className="field">
                          <label>
                            From Reading
                          </label>

                          <input
                            type="number"
                            min="0"
                            value={duration.from}
                            onChange={(e) =>
                              updateDuration(
                                index,
                                "from",
                                e.target.value
                              )
                            }
                            onWheel={
                              preventWheelChange
                            }
                            placeholder="12500"
                          />

                          {hasFrom &&
                            Number(duration.from) <
                            0 && (
                              <span className="error">
                                Reading cannot be
                                negative.
                              </span>
                            )}
                        </div>

                        <div className="field">
                          <label>
                            To Reading
                          </label>

                          <input
                            type="number"
                            min="0"
                            value={duration.to}
                            onChange={(e) =>
                              updateDuration(
                                index,
                                "to",
                                e.target.value
                              )
                            }
                            onWheel={
                              preventWheelChange
                            }
                            placeholder="12650"
                          />

                          {invalid && (
                            <span className="error">
                              To reading cannot be
                              less than From reading.
                            </span>
                          )}
                        </div>

                        <div className="duration-result">
                          <span>Units</span>

                          <strong>
                            {units.toLocaleString()}
                          </strong>
                        </div>

                        {durations.length > 1 && (
                          <button
                            className="remove-duration"
                            onClick={() =>
                              removeDuration(index)
                            }
                            aria-label="Remove duration"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  }
                )}
              </div>

              <button
                className="add-duration-button"
                onClick={addDuration}
              >
                + Add Another Duration
              </button>
            </section>

            {/* DURATION SUMMARY */}
            <section className="duration-summary">

              <div>
                <span>Total Units</span>

                <strong>
                  {durationTotalUnits.toLocaleString()}
                </strong>
              </div>

              <div>
                <span>Price Per Unit</span>

                <strong>
                  {formatRs(toWholeRupees(pricePerUnit))}
                </strong>
              </div>

              <div>
                <span>Total Payable</span>

                <strong>
                  {formatRs(durationPayable)}
                </strong>
              </div>

              <button
                className="download-button"
                onClick={addDurationPerson}
                disabled={
                  !durationName.trim() ||
                  durationTotalUnits <= 0
                }
              >
                + Add to People
              </button>
            </section>
          </>
        )}

        {activePage === "history" && <History />}
      </main>

      {/* --------------------------------------------------
          HIDDEN RECEIPT
      -------------------------------------------------- */}

      <div
        id="complete-receipt"
        className="receipt"
      >
        <div className="receipt-header">
          <div>
            <h1>TUBEWELL</h1>
            <p>Consumption & Payment Receipt</p>
          </div>

          <div className="receipt-date">
            {monthLabel(billMonth || currentMonth())}
            {" · "}
            {new Date().toLocaleDateString()}
          </div>
        </div>

        <div className="receipt-info">
          <div>
            <span>Meter Units</span>
            <strong>
              {totalMeterUnits.toLocaleString()}
            </strong>
          </div>

          <div>
            <span>Total Bill</span>
            <strong>
              {formatRs(roundUpToTen(Number(totalBill || 0)))}
            </strong>
          </div>

          <div>
            <span>Price / Unit</span>
            <strong>
              {formatRs(toWholeRupees(pricePerUnit))}
            </strong>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Person</th>
              <th>Units</th>
              <th>Payable</th>
            </tr>
          </thead>

          <tbody>
            {people.map((item, index) => (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>{item.name}</td>
                <td>
                  {item.units.toLocaleString()}
                </td>
                <td>
                  {formatRs(getPayable(item.units))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="receipt-total">
          <div>
            <span>Total Units</span>
            <strong>
              {totalPeopleUnits.toLocaleString()}
            </strong>
          </div>

          <div>
            <span>Total Payable</span>
            <strong>
              {formatRs(totalPayable)}
            </strong>
          </div>
        </div>

        <p className="receipt-footer">
          Generated by Tubewell Billing System
        </p>
      </div>
    </div>
  );
}

export default App;