import { useEffect, useRef } from "react";

function NumberInput({ value, onChange, ...props }) {
  const inputRef = useRef(null);

  useEffect(() => {
    const input = inputRef.current;

    if (!input) return;

    const handleWheel = (e) => {
      e.preventDefault();
    };

    input.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    return () => {
      input.removeEventListener("wheel", handleWheel);
    };
  }, []);

  return (
    <input
      ref={inputRef}
      {...props}
      type="number"
      value={value}
      onChange={onChange}
    />
  );
}

export default NumberInput;