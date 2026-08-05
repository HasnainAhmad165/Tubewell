import React, { useEffect, useRef, useState } from "react";
import "./App.css";

/* =========================================================
   CONSTANTS
========================================================= */

const MAX_READING = 999999999;
const MAX_BILL = 999999999999;
const MAX_PEOPLE = 100;


/* =========================================================
   HELPERS
========================================================= */

const safeNumber = (value) => {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
};


const formatMoney = (amount) => {
  if (!Number.isFinite(Number(amount))) {
    return "0.00";
  }

  return Number(amount).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};


/* =========================================================
   NUMBER INPUT
   - Removes spinner arrows through CSS
   - Prevents mouse wheel changing value
========================================================= */

function NumberInput({
  value,
  onChange,
  onBlur,
  placeholder,
  min = 0,
  max = MAX_READING,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    const input = inputRef.current;

    if (!input) return;

    const preventWheel = (event) => {
      event.preventDefault();
      input.blur();
    };

    input.addEventListener(
      "wheel",
      preventWheel,
      {
        passive: false,
      }
    );

    return () => {
      input.removeEventListener(
        "wheel",
        preventWheel
      );
    };
  }, []);

  return (
    <input
      ref={inputRef}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step="1"
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      placeholder={placeholder}
    />
  );
}


/* =========================================================
   APP
========================================================= */

function App() {

  /* =======================================================
     MAIN METER
  ======================================================= */

  const [meterFrom, setMeterFrom] =
    useState("");

  const [meterTo, setMeterTo] =
    useState("");

  const [totalBill, setTotalBill] =
    useState("");


  /* =======================================================
     PEOPLE
  ======================================================= */

  const [people, setPeople] =
    useState([
      {
        id: Date.now(),
        name: "",
        from: "",
        to: "",
      },
    ]);


  /* =======================================================
     MOBILE MENU
  ======================================================= */

  const [menuOpen, setMenuOpen] =
    useState(false);


  /* =======================================================
     VALIDATION
  ======================================================= */

  const [errors, setErrors] =
    useState({});

  const [touchedFields, setTouchedFields] =
    useState({});

  const [submitAttempted, setSubmitAttempted] =
    useState(false);


  /* =======================================================
     MAIN VALUES
  ======================================================= */

  const fromValue =
    safeNumber(meterFrom);

  const toValue =
    safeNumber(meterTo);

  const billValue =
    safeNumber(totalBill);


  /* =======================================================
     TOTAL UNITS
  ======================================================= */

  const totalUnits =
    fromValue !== null &&
    toValue !== null &&
    toValue >= fromValue
      ? toValue - fromValue
      : 0;


  /* =======================================================
     PRICE PER UNIT
  ======================================================= */

  const pricePerUnit =
    totalUnits > 0 &&
    billValue !== null &&
    billValue >= 0
      ? billValue / totalUnits
      : 0;


  /* =======================================================
     MAIN VALIDATION
  ======================================================= */

  const validateMainBill = () => {

    const newErrors = {};

    const from =
      safeNumber(meterFrom);

    const to =
      safeNumber(meterTo);

    const bill =
      safeNumber(totalBill);


    /* FROM */

    if (meterFrom === "") {

      newErrors.meterFrom =
        "Starting reading is required.";

    } else if (
      from === null ||
      from < 0 ||
      from > MAX_READING
    ) {

      newErrors.meterFrom =
        "Enter a valid meter reading.";

    }


    /* TO */

    if (meterTo === "") {

      newErrors.meterTo =
        "Ending reading is required.";

    } else if (
      to === null ||
      to < 0 ||
      to > MAX_READING
    ) {

      newErrors.meterTo =
        "Enter a valid meter reading.";

    }


    /* RANGE */

    if (
      from !== null &&
      to !== null &&
      to < from
    ) {

      newErrors.meterTo =
        "Ending reading cannot be smaller than starting reading.";

    }


    /* BILL */

    if (totalBill === "") {

      newErrors.totalBill =
        "Electricity bill is required.";

    } else if (
      bill === null ||
      bill < 0 ||
      bill > MAX_BILL
    ) {

      newErrors.totalBill =
        "Enter a valid bill amount.";

    }


    /* ZERO UNITS */

    if (
      from !== null &&
      to !== null &&
      from === to &&
      bill !== null &&
      bill > 0
    ) {

      newErrors.totalBill =
        "Cannot calculate price per unit when units are zero.";

    }


    setErrors(newErrors);

    return (
      Object.keys(newErrors).length === 0
    );
  };


  /* =======================================================
     PERSON UNITS
  ======================================================= */

  const getPersonUnits = (person) => {

    const from =
      safeNumber(person.from);

    const to =
      safeNumber(person.to);

    if (
      from === null ||
      to === null ||
      from < 0 ||
      to < 0 ||
      to < from
    ) {
      return 0;
    }

    return to - from;
  };


  /* =======================================================
     PERSON BILL
  ======================================================= */

  const getPersonBill = (person) => {

    const units =
      getPersonUnits(person);

    if (
      units <= 0 ||
      pricePerUnit <= 0
    ) {
      return 0;
    }

    return (
      units *
      pricePerUnit
    );
  };


  /* =======================================================
     TOTAL PEOPLE UNITS
  ======================================================= */

  const totalPeopleUnits =
    people.reduce(
      (total, person) => {
        return (
          total +
          getPersonUnits(person)
        );
      },
      0
    );


  /* =======================================================
     TOTAL PAYABLE
  ======================================================= */

  const totalPayable =
    people.reduce(
      (total, person) => {
        return (
          total +
          getPersonBill(person)
        );
      },
      0
    );


  /* =======================================================
     REMAINING UNITS
  ======================================================= */

  const remainingUnits =
    totalUnits -
    totalPeopleUnits;


  /* =======================================================
     PERSON VALIDATION
  ======================================================= */

  const validatePerson = (person) => {

    const personErrors = {};

    const from =
      safeNumber(person.from);

    const to =
      safeNumber(person.to);

    const overallFrom =
      safeNumber(meterFrom);

    const overallTo =
      safeNumber(meterTo);


    /* NAME */

    if (
      !person.name.trim()
    ) {

      personErrors.name =
        "Name is required.";

    }


    /* FROM */

    if (person.from === "") {

      personErrors.from =
        "Starting reading is required.";

    } else if (
      from === null ||
      from < 0 ||
      from > MAX_READING
    ) {

      personErrors.from =
        "Invalid starting reading.";

    }


    /* TO */

    if (person.to === "") {

      personErrors.to =
        "Ending reading is required.";

    } else if (
      to === null ||
      to < 0 ||
      to > MAX_READING
    ) {

      personErrors.to =
        "Invalid ending reading.";

    }


    /* PERSON RANGE */

    if (
      from !== null &&
      to !== null &&
      to < from
    ) {

      personErrors.to =
        "Ending reading cannot be smaller.";

    }


    /* OVERALL RANGE */

    if (
      from !== null &&
      overallFrom !== null &&
      from < overallFrom
    ) {

      personErrors.from =
        `Cannot be below ${overallFrom}.`;

    }


    if (
      to !== null &&
      overallTo !== null &&
      to > overallTo
    ) {

      personErrors.to =
        `Cannot exceed ${overallTo}.`;

    }


    return personErrors;
  };


  /* =======================================================
     FIELD TOUCH
  ======================================================= */

  const markTouched = (
    personId,
    field
  ) => {

    setTouchedFields(
      (previous) => ({
        ...previous,
        [`${personId}-${field}`]:
          true,
      })
    );
  };


  const shouldShowError = (
    personId,
    field
  ) => {

    return (
      submitAttempted ||
      touchedFields[
        `${personId}-${field}`
      ]
    );
  };


  /* =======================================================
     ADD PERSON
  ======================================================= */

  const addPerson = () => {

    if (
      people.length >=
      MAX_PEOPLE
    ) {

      alert(
        `Maximum ${MAX_PEOPLE} people can be added.`
      );

      return;
    }


    setPeople(
      (previous) => [
        ...previous,
        {
          id:
            Date.now() +
            Math.random(),
          name: "",
          from: "",
          to: "",
        },
      ]
    );
  };


  /* =======================================================
     REMOVE PERSON
  ======================================================= */

  const removePerson = (
    id
  ) => {

    if (
      people.length <= 1
    ) {

      alert(
        "At least one person must remain."
      );

      return;
    }


    setPeople(
      (previous) =>
        previous.filter(
          (person) =>
            person.id !== id
        )
    );
  };


  /* =======================================================
     UPDATE PERSON
  ======================================================= */

  const updatePerson = (
    id,
    field,
    value
  ) => {

    setPeople(
      (previous) =>
        previous.map(
          (person) =>
            person.id === id
              ? {
                  ...person,
                  [field]: value,
                }
              : person
        )
    );
  };


  /* =======================================================
     DUPLICATE NAMES
  ======================================================= */

  const hasDuplicateNames =
    () => {

      const names =
        people
          .map(
            (person) =>
              person.name
                .trim()
                .toLowerCase()
          )
          .filter(Boolean);

      return (
        new Set(names).size !==
        names.length
      );
    };


  /* =======================================================
     RESET
  ======================================================= */

  const resetAll = () => {

    const confirmed =
      window.confirm(
        "Are you sure you want to reset everything?"
      );

    if (!confirmed) {
      return;
    }


    setMeterFrom("");
    setMeterTo("");
    setTotalBill("");


    setPeople([
      {
        id: Date.now(),
        name: "",
        from: "",
        to: "",
      },
    ]);


    setErrors({});
    setTouchedFields({});
    setSubmitAttempted(false);
  };


  /* =======================================================
     CANVAS ROUNDED RECTANGLE
  ======================================================= */

  const roundRect = (
    ctx,
    x,
    y,
    width,
    height,
    radius
  ) => {

    ctx.beginPath();

    ctx.moveTo(
      x + radius,
      y
    );

    ctx.lineTo(
      x + width - radius,
      y
    );

    ctx.quadraticCurveTo(
      x + width,
      y,
      x + width,
      y + radius
    );

    ctx.lineTo(
      x + width,
      y + height - radius
    );

    ctx.quadraticCurveTo(
      x + width,
      y + height,
      x + width - radius,
      y + height
    );

    ctx.lineTo(
      x + radius,
      y + height
    );

    ctx.quadraticCurveTo(
      x,
      y + height,
      x,
      y + height - radius
    );

    ctx.lineTo(
      x,
      y + radius
    );

    ctx.quadraticCurveTo(
      x,
      y,
      x + radius,
      y
    );

    ctx.closePath();
  };


  /* =======================================================
     DOWNLOAD COMPLETE RECEIPT
======================================================= */

  const downloadReceipt = () => {

    setSubmitAttempted(true);


    /* MAIN VALIDATION */

    if (!validateMainBill()) {

      alert(
        "Please fix the meter and bill details first."
      );

      return;
    }


    /* PERSON VALIDATION */

    const validationMessages = [];


    people.forEach(
      (person, index) => {

        const personErrors =
          validatePerson(
            person
          );


        if (
          Object.keys(
            personErrors
          ).length > 0
        ) {

          validationMessages.push(
            `Person ${index + 1}: ${Object.values(
              personErrors
            ).join(", ")}`
          );
        }
      }
    );


    if (
      validationMessages.length > 0
    ) {

      alert(
        validationMessages.join(
          "\n"
        )
      );

      return;
    }


    /* DUPLICATE NAMES */

    if (
      hasDuplicateNames()
    ) {

      alert(
        "Please use different names for each person."
      );

      return;
    }


    /* PEOPLE > TOTAL */

    if (
      totalPeopleUnits >
      totalUnits
    ) {

      alert(
        `People consumption (${totalPeopleUnits} units) cannot exceed total tubewell consumption (${totalUnits} units).`
      );

      return;
    }


    /* ZERO CONSUMPTION */

    if (
      totalPeopleUnits <= 0
    ) {

      alert(
        "No person consumption has been entered."
      );

      return;
    }


    /* =====================================================
       CANVAS
    ===================================================== */

    const width = 1400;

    const rowHeight = 92;

    const height =
      1050 +
      people.length *
        rowHeight;


    const canvas =
      document.createElement(
        "canvas"
      );

    canvas.width =
      width;

    canvas.height =
      height;


    const ctx =
      canvas.getContext(
        "2d"
      );


    if (!ctx) {

      alert(
        "Receipt generation is not supported by this browser."
      );

      return;
    }


    /* BACKGROUND */

    ctx.fillStyle =
      "#f3f5f9";

    ctx.fillRect(
      0,
      0,
      width,
      height
    );


    /* RECEIPT */

    ctx.fillStyle =
      "#ffffff";

    roundRect(
      ctx,
      60,
      50,
      width - 120,
      height - 100,
      28
    );

    ctx.fill();


    /* HEADER */

    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 54px Arial";

    ctx.fillText(
      "TUBEWELL",
      110,
      135
    );


    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "26px Arial";

    ctx.fillText(
      "Electricity Consumption Statement",
      110,
      180
    );


    const date =
      new Date();

    const dateString =
      date.toLocaleDateString(
        "en-PK",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      );


    ctx.textAlign =
      "right";

    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "22px Arial";

    ctx.fillText(
      dateString,
      width - 110,
      135
    );


    /* DIVIDER */

    ctx.beginPath();

    ctx.moveTo(
      110,
      220
    );

    ctx.lineTo(
      width - 110,
      220
    );

    ctx.strokeStyle =
      "#e5e7eb";

    ctx.lineWidth = 2;

    ctx.stroke();


    /* SUMMARY TITLE */

    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 29px Arial";

    ctx.fillText(
      "Meter & Bill Summary",
      110,
      275
    );


    /* SUMMARY BOXES */

    const boxY = 310;

    const boxWidth = 370;

    const boxHeight = 125;

    const gap = 30;


    const drawSummaryBox = (
      x,
      label,
      value
    ) => {

      ctx.fillStyle =
        "#f8fafc";

      roundRect(
        ctx,
        x,
        boxY,
        boxWidth,
        boxHeight,
        16
      );

      ctx.fill();


      ctx.textAlign =
        "left";

      ctx.fillStyle =
        "#6b7280";

      ctx.font =
        "18px Arial";

      ctx.fillText(
        label,
        x + 25,
        boxY + 40
      );


      ctx.fillStyle =
        "#111827";

      ctx.font =
        "bold 30px Arial";

      ctx.fillText(
        value,
        x + 25,
        boxY + 87
      );
    };


    drawSummaryBox(
      110,
      "STARTING READING",
      String(meterFrom)
    );


    drawSummaryBox(
      110 +
        boxWidth +
        gap,
      "ENDING READING",
      String(meterTo)
    );


    drawSummaryBox(
      110 +
        (boxWidth + gap) *
          2,
      "TOTAL UNITS",
      `${totalUnits} Units`
    );


    /* BILL DETAILS */

    const billY =
      boxY + 175;


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "21px Arial";

    ctx.fillText(
      "Electricity Bill",
      110,
      billY
    );


    ctx.textAlign =
      "right";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 25px Arial";

    ctx.fillText(
      `Rs. ${formatMoney(
        billValue
      )}`,
      width - 110,
      billY
    );


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "21px Arial";

    ctx.fillText(
      "Price Per Unit",
      110,
      billY + 55
    );


    ctx.textAlign =
      "right";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 25px Arial";

    ctx.fillText(
      `Rs. ${formatMoney(
        pricePerUnit
      )}`,
      width - 110,
      billY + 55
    );


    /* PEOPLE TABLE */

    const tableTitleY =
      billY + 115;


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 29px Arial";

    ctx.fillText(
      "People Consumption",
      110,
      tableTitleY
    );


    const headerY =
      tableTitleY + 45;


    ctx.fillStyle =
      "#111827";

    ctx.fillRect(
      110,
      headerY,
      width - 220,
      65
    );


    ctx.fillStyle =
      "#ffffff";

    ctx.font =
      "bold 18px Arial";

    ctx.textAlign =
      "left";

    ctx.fillText(
      "PERSON",
      135,
      headerY + 40
    );

    ctx.fillText(
      "FROM",
      540,
      headerY + 40
    );

    ctx.fillText(
      "TO",
      700,
      headerY + 40
    );

    ctx.fillText(
      "UNITS",
      850,
      headerY + 40
    );


    ctx.textAlign =
      "right";

    ctx.fillText(
      "PAYABLE",
      width - 135,
      headerY + 40
    );


    /* PEOPLE ROWS */

    let currentY =
      headerY + 65;


    people.forEach(
      (person, index) => {

        const units =
          getPersonUnits(
            person
          );

        const amount =
          getPersonBill(
            person
          );


        if (
          index % 2 === 0
        ) {

          ctx.fillStyle =
            "#f8fafc";

          ctx.fillRect(
            110,
            currentY,
            width - 220,
            rowHeight
          );
        }


        ctx.beginPath();

        ctx.moveTo(
          110,
          currentY +
            rowHeight
        );

        ctx.lineTo(
          width - 110,
          currentY +
            rowHeight
        );

        ctx.strokeStyle =
          "#e5e7eb";

        ctx.lineWidth = 1;

        ctx.stroke();


        ctx.textAlign =
          "left";

        ctx.fillStyle =
          "#111827";

        ctx.font =
          "bold 19px Arial";

        ctx.fillText(
          person.name.trim(),
          135,
          currentY + 38
        );


        ctx.font =
          "19px Arial";

        ctx.fillText(
          String(person.from),
          540,
          currentY + 38
        );


        ctx.fillText(
          String(person.to),
          700,
          currentY + 38
        );


        ctx.font =
          "bold 19px Arial";

        ctx.fillText(
          String(units),
          850,
          currentY + 38
        );


        ctx.textAlign =
          "right";

        ctx.font =
          "bold 20px Arial";

        ctx.fillText(
          `Rs. ${formatMoney(
            amount
          )}`,
          width - 135,
          currentY + 38
        );


        currentY +=
          rowHeight;
      }
    );


    /* TOTALS */

    const totalsY =
      currentY + 45;


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "21px Arial";

    ctx.fillText(
      "People Total Consumption",
      110,
      totalsY
    );


    ctx.textAlign =
      "right";

    ctx.fillStyle =
      "#111827";

    ctx.font =
      "bold 24px Arial";

    ctx.fillText(
      `${totalPeopleUnits} Units`,
      width - 110,
      totalsY
    );


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#6b7280";

    ctx.font =
      "21px Arial";

    ctx.fillText(
      "Remaining Units",
      110,
      totalsY + 55
    );


    ctx.textAlign =
      "right";

    ctx.fillStyle =
      remainingUnits < 0
        ? "#dc2626"
        : "#111827";

    ctx.font =
      "bold 24px Arial";

    ctx.fillText(
      `${remainingUnits} Units`,
      width - 110,
      totalsY + 55
    );


    /* FINAL PAYABLE */

    const finalY =
      totalsY + 100;


    ctx.fillStyle =
      "#111827";

    roundRect(
      ctx,
      110,
      finalY,
      width - 220,
      150,
      20
    );

    ctx.fill();


    ctx.textAlign =
      "left";

    ctx.fillStyle =
      "#9ca3af";

    ctx.font =
      "20px Arial";

    ctx.fillText(
      "TOTAL PAYABLE FROM ALL PEOPLE",
      150,
      finalY + 58
    );


    ctx.fillStyle =
      "#ffffff";

    ctx.font =
      "bold 44px Arial";

    ctx.fillText(
      `Rs. ${formatMoney(
        totalPayable
      )}`,
      150,
      finalY + 112
    );


    /* FOOTER */

    ctx.textAlign =
      "center";

    ctx.fillStyle =
      "#9ca3af";

    ctx.font =
      "18px Arial";

    ctx.fillText(
      "Generated by Tubewell Bill Calculator",
      width / 2,
      height - 95
    );


    ctx.font =
      "16px Arial";

    ctx.fillText(
      "Please keep this statement for your records.",
      width / 2,
      height - 65
    );


    /* DOWNLOAD */

    const link =
      document.createElement(
        "a"
      );


    const dateForFile =
      new Date()
        .toISOString()
        .split("T")[0];


    link.download =
      `Tubewell_Bill_${dateForFile}.png`;


    link.href =
      canvas.toDataURL(
        "image/png"
      );


    link.click();
  };


  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="app">

      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside
        className={`sidebar ${
          menuOpen
            ? "open"
            : ""
        }`}
      >

        <div className="sidebar-header">

          <div className="brand">

            <div className="brand-icon">
              ⚡
            </div>

            <div>

              <h2>
                Tubewell
              </h2>

              <span>
                Bill Manager
              </span>

            </div>

          </div>


          <button
            className="close-menu"
            onClick={() =>
              setMenuOpen(
                false
              )
            }
            aria-label="Close menu"
          >
            ×
          </button>

        </div>


        <nav className="sidebar-nav">

          <button
            className="nav-item active"
            onClick={() =>
              setMenuOpen(
                false
              )
            }
          >

            <span>
              ▦
            </span>

            Dashboard

          </button>

        </nav>


        <div className="sidebar-bottom">

          <span>
            Bill Management System
          </span>

          <small>
            Simple • Accurate • Fast
          </small>

        </div>

      </aside>


      {/* MOBILE OVERLAY */}

      {menuOpen && (
        <div
          className="overlay"
          onClick={() =>
            setMenuOpen(
              false
            )
          }
        />
      )}


      {/* =================================================
          MAIN
      ================================================= */}

      <main className="main">

        {/* TOPBAR */}

        <header className="topbar">

          <button
            className="hamburger"
            onClick={() =>
              setMenuOpen(
                true
              )
            }
            aria-label="Open menu"
          >
            ☰
          </button>


          <div>

            <h1>
              Bill Calculator
            </h1>

            <p>
              Calculate and manage
              tubewell electricity
              consumption
            </p>

          </div>

        </header>


        {/* CONTENT */}

        <div className="content">

          {/* =================================================
              METER DETAILS
          ================================================= */}

          <section className="card">

            <div className="section-heading">

              <div>

                <h2>
                  Meter & Bill Details
                </h2>

                <p>
                  Enter the overall meter
                  readings and electricity
                  bill.
                </p>

              </div>

            </div>


            <div className="form-grid">

              {/* FROM */}

              <div className="form-group">

                <label>
                  Starting Reading
                </label>

                <NumberInput
                  value={
                    meterFrom
                  }
                  onChange={(e) =>
                    setMeterFrom(
                      e.target.value
                    )
                  }
                  placeholder="12500"
                />

                {submitAttempted &&
                  errors.meterFrom && (
                    <small className="field-error">
                      {
                        errors.meterFrom
                      }
                    </small>
                  )}

              </div>


              {/* TO */}

              <div className="form-group">

                <label>
                  Ending Reading
                </label>

                <NumberInput
                  value={
                    meterTo
                  }
                  onChange={(e) =>
                    setMeterTo(
                      e.target.value
                    )
                  }
                  placeholder="13250"
                />

                {submitAttempted &&
                  errors.meterTo && (
                    <small className="field-error">
                      {
                        errors.meterTo
                      }
                    </small>
                  )}

              </div>


              {/* BILL */}

              <div className="form-group">

                <label>
                  Electricity Bill
                </label>

                <div className="currency-input">

                  <span>
                    Rs.
                  </span>

                  <NumberInput
                    value={
                      totalBill
                    }
                    onChange={(e) =>
                      setTotalBill(
                        e.target.value
                      )
                    }
                    placeholder="15000"
                    max={
                      MAX_BILL
                    }
                  />

                </div>

                {submitAttempted &&
                  errors.totalBill && (
                    <small className="field-error">
                      {
                        errors.totalBill
                      }
                    </small>
                  )}

              </div>

            </div>


            {/* SUMMARY */}

            <div className="summary">

              <div className="summary-card">

                <span>
                  Total Consumption
                </span>

                <strong>
                  {totalUnits.toLocaleString()}
                </strong>

                <small>
                  Units
                </small>

              </div>


              <div className="summary-card">

                <span>
                  Rate Per Unit
                </span>

                <strong>
                  Rs.{" "}
                  {formatMoney(
                    pricePerUnit
                  )}
                </strong>

                <small>
                  Per unit
                </small>

              </div>


              <div className="summary-card">

                <span>
                  Total Bill
                </span>

                <strong>
                  Rs.{" "}
                  {formatMoney(
                    billValue
                  )}
                </strong>

                <small>
                  Electricity bill
                </small>

              </div>

            </div>

          </section>


          {/* =================================================
              PEOPLE
          ================================================= */}

          <section className="card">

            <div className="people-heading">

              <div>

                <h2>
                  People & Consumption
                </h2>

                <p>
                  Add each person and
                  calculate their share.
                </p>

              </div>


              <button
                className="primary-btn"
                onClick={
                  addPerson
                }
              >

                <span>
                  +
                </span>

                Add Person

              </button>

            </div>


            {/* WARNING */}

            {totalPeopleUnits >
              totalUnits &&
              totalUnits > 0 && (

              <div className="warning-box">

                Total people consumption
                ({totalPeopleUnits} units)
                exceeds total tubewell
                consumption ({totalUnits} units).

              </div>

            )}


            {/* DUPLICATE WARNING */}

            {hasDuplicateNames() && (

              <div className="warning-box">

                Two or more people have
                the same name.

              </div>

            )}


            {/* PEOPLE */}

            <div className="people-list">

              {people.map(
                (
                  person,
                  index
                ) => {

                  const units =
                    getPersonUnits(
                      person
                    );

                  const amount =
                    getPersonBill(
                      person
                    );

                  const personErrors =
                    validatePerson(
                      person
                    );


                  return (

                    <div
                      className="person-card"
                      key={
                        person.id
                      }
                    >

                      {/* HEADER */}

                      <div className="person-header">

                        <div className="person-info">

                          <div className="person-number">
                            {
                              index + 1
                            }
                          </div>


                          <div>

                            <h3>

                              {
                                person.name.trim() ||
                                `Person ${
                                  index + 1
                                }`
                              }

                            </h3>

                            <span>

                              {
                                units
                              }{" "}
                              units consumed

                            </span>

                          </div>

                        </div>


                        {people.length >
                          1 && (

                          <button
                            className="delete-btn"
                            onClick={() =>
                              removePerson(
                                person.id
                              )
                            }
                          >
                            Remove
                          </button>

                        )}

                      </div>


                      {/* FIELDS */}

                      <div className="person-fields">

                        {/* NAME */}

                        <div className="form-group">

                          <label>
                            Name
                          </label>

                          <input
                            type="text"
                            value={
                              person.name
                            }
                            maxLength={
                              100
                            }
                            placeholder="Enter person name"
                            className={
                              shouldShowError(
                                person.id,
                                "name"
                              ) &&
                              personErrors.name
                                ? "input-error"
                                : ""
                            }
                            onChange={(e) =>
                              updatePerson(
                                person.id,
                                "name",
                                e.target.value
                              )
                            }
                            onBlur={() =>
                              markTouched(
                                person.id,
                                "name"
                              )
                            }
                          />

                          {shouldShowError(
                            person.id,
                            "name"
                          ) &&
                            personErrors.name && (

                            <small className="field-error">

                              {
                                personErrors.name
                              }

                            </small>

                          )}

                        </div>


                        {/* FROM */}

                        <div className="form-group">

                          <label>
                            From Reading
                          </label>

                          <NumberInput
                            value={
                              person.from
                            }
                            placeholder="12500"
                            onChange={(e) =>
                              updatePerson(
                                person.id,
                                "from",
                                e.target.value
                              )
                            }
                            onBlur={() =>
                              markTouched(
                                person.id,
                                "from"
                              )
                            }
                          />

                          {shouldShowError(
                            person.id,
                            "from"
                          ) &&
                            personErrors.from && (

                            <small className="field-error">

                              {
                                personErrors.from
                              }

                            </small>

                          )}

                        </div>


                        {/* TO */}

                        <div className="form-group">

                          <label>
                            To Reading
                          </label>

                          <NumberInput
                            value={
                              person.to
                            }
                            placeholder="12650"
                            onChange={(e) =>
                              updatePerson(
                                person.id,
                                "to",
                                e.target.value
                              )
                            }
                            onBlur={() =>
                              markTouched(
                                person.id,
                                "to"
                              )
                            }
                          />

                          {shouldShowError(
                            person.id,
                            "to"
                          ) &&
                            personErrors.to && (

                            <small className="field-error">

                              {
                                personErrors.to
                              }

                            </small>

                          )}

                        </div>


                        {/* CONSUMPTION */}

                        <div className="calculation-box">

                          <span>
                            Consumption
                          </span>

                          <strong>
                            {units} Units
                          </strong>

                        </div>


                        {/* PAYABLE */}

                        <div className="calculation-box payable">

                          <span>
                            Payable
                          </span>

                          <strong>
                            Rs.{" "}
                            {formatMoney(
                              amount
                            )}
                          </strong>

                        </div>

                      </div>

                    </div>

                  );
                }
              )}

            </div>


            {/* TOTAL */}

            <div className="total-bar">

              <div className="total-info">

                <span>
                  Total Payable
                </span>

                <strong>
                  Rs.{" "}
                  {formatMoney(
                    totalPayable
                  )}
                </strong>

              </div>


              <div className="total-actions">

                <button
                  className="download-btn"
                  onClick={
                    downloadReceipt
                  }
                >
                  ↓ &nbsp; Download
                  Complete Receipt
                </button>


                <button
                  className="reset-btn"
                  onClick={
                    resetAll
                  }
                >
                  Reset
                </button>

              </div>

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}

export default App;