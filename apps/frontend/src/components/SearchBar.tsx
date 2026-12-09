import { useState } from "react";
import { useSearchContext } from "../contexts/SearchContext";
import { MdTravelExplore } from "react-icons/md";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useNavigate } from "react-router-dom";

const SearchBar = () => {
  const navigate = useNavigate();
  const search = useSearchContext();

  const [destination, setDestination] = useState<string>(search.destination);
  const [checkIn, setCheckIn] = useState<Date>(search.checkIn);
  const [checkOut, setCheckOut] = useState<Date>(search.checkOut);
  const [adultCount, setAdultCount] = useState<number>(search.adultCount);
  const [childCount, setChildCount] = useState<number>(search.childCount);

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    search.saveSearchValues(destination, checkIn, checkOut, adultCount, childCount);

    navigate("/search");
  };

  const handleClear = () => {
    const today = new Date();
    setDestination("");
    setCheckIn(today);
    setCheckOut(today);
    setAdultCount(1);
    setChildCount(0);
    search.saveSearchValues("", today, today, 1, 0);
  };

  const minDate = new Date();
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1);

  return (
    <form onSubmit={handleSubmit} className="relative -mt-8 grid items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-lg shadow-ink/10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border-strong bg-canvas px-3 py-2">
        <MdTravelExplore size={22} aria-hidden="true" className="shrink-0 text-primary" />
        <input aria-label="Destination" placeholder="Where are you going?" className="min-w-0 w-full placeholder:text-text-secondary" value={destination} onChange={(event) => setDestination(event.target.value)} />
      </div>
      <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border-strong bg-canvas px-3 py-2">
        <label className="flex min-w-0 items-center gap-1 text-sm text-text-secondary">
          Adults:
          <input className="w-full min-w-8 font-semibold text-text-primary" type="number" min={1} max={20} value={adultCount} onChange={(event) => setAdultCount(parseInt(event.target.value))} />
        </label>
        <label className="flex min-w-0 items-center gap-1 text-sm text-text-secondary">
          Children:
          <input className="w-full min-w-8 font-semibold text-text-primary" type="number" min={0} max={20} value={childCount} onChange={(event) => setChildCount(parseInt(event.target.value))} />
        </label>
      </div>
      <div>
        <DatePicker
          selected={checkIn}
          onChange={(date: Date | null) => {
            if (date) setCheckIn(date);
          }}
          selectsStart
          startDate={checkIn}
          endDate={checkOut}
          minDate={minDate}
          maxDate={maxDate}
          ariaLabel="Check-in date"
          placeholderText="Check-in Date"
          className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 placeholder:text-text-secondary"
          wrapperClassName="w-full"
          calendarClassName="booking-calendar"
          popperClassName="booking-calendar-popper"
        />
      </div>
      <div>
        <DatePicker
          selected={checkOut}
          onChange={(date: Date | null) => {
            if (date) setCheckOut(date);
          }}
          selectsEnd
          startDate={checkIn}
          endDate={checkOut}
          minDate={minDate}
          maxDate={maxDate}
          ariaLabel="Check-out date"
          placeholderText="Check-out Date"
          className="w-full rounded-lg border border-border-strong bg-canvas px-3 py-2 placeholder:text-text-secondary"
          wrapperClassName="w-full"
          calendarClassName="booking-calendar"
          popperClassName="booking-calendar-popper"
        />
      </div>
      <div className="flex gap-1">
        <button type="submit" className="flex-1 rounded-lg bg-primary px-3 py-2 font-semibold text-on-primary hover:bg-primary-hover">
          Search
        </button>
        <button type="button" onClick={handleClear} className="rounded-lg border border-border-strong px-3 py-2 font-semibold hover:bg-surface-secondary">
          Clear
        </button>
      </div>
    </form>
  );
};

export default SearchBar;
