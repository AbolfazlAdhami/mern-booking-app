import { useState } from "react";
import { useSearchContext } from "../contexts/SearchContext";
import { MdTravelExplore } from "react-icons/md";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { useNavigate } from "react-router-dom";
import { guestCount, localDate, nextNight, stayDates } from "@/utils/stays";

const fromDay = (date: string) => new Date(`${date}T00:00:00`);

const SearchBar = ({ params, compact = false }: { params?: URLSearchParams; compact?: boolean }) => {
  const navigate = useNavigate();
  const search = useSearchContext();
  const initialDates = stayDates(
    params ??
      new URLSearchParams({
        checkIn: localDate(search.checkIn),
        checkOut: localDate(search.checkOut),
      }),
  );
  const [destination, setDestination] = useState(params ? (params.get("destination") ?? "") : search.destination);
  const [checkIn, setCheckIn] = useState(() => fromDay(initialDates.checkIn));
  const [checkOut, setCheckOut] = useState(() => fromDay(initialDates.checkOut));
  const [adultCount, setAdultCount] = useState(params ? guestCount(params.get("adultCount"), 1, 1) : search.adultCount);
  const [childCount, setChildCount] = useState(params ? guestCount(params.get("childCount"), 0, 0) : search.childCount);

  const handleSubmit = (event: React.SyntheticEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    next.delete("page");
    next.set("destination", destination.trim());
    next.set("checkIn", localDate(checkIn));
    next.set("checkOut", localDate(checkOut));
    next.set("adultCount", String(adultCount));
    next.set("childCount", String(childCount));
    search.saveSearchValues(destination.trim(), checkIn, checkOut, adultCount, childCount);
    navigate(`/search?${next}`);
  };

  const handleClear = () => {
    const today = fromDay(localDate());
    const tomorrow = fromDay(nextNight(localDate()));
    setDestination("");
    setCheckIn(today);
    setCheckOut(tomorrow);
    setAdultCount(1);
    setChildCount(0);
    search.saveSearchValues("", today, tomorrow, 1, 0);
    if (params) navigate("/search");
  };

  const minDate = new Date();
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1);

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative grid items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-lg shadow-ink/10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 ${compact ? "" : "-mt-8"}`}
    >
      <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border-strong bg-canvas px-3 py-2">
        <MdTravelExplore size={22} aria-hidden="true" className="shrink-0 text-primary" />
        <input aria-label="Destination" placeholder="Where are you going?" className="min-w-0 w-full placeholder:text-text-secondary" value={destination} onChange={(event) => setDestination(event.target.value)} />
      </div>
      <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border-strong bg-canvas px-3 py-2">
        <label className="flex min-w-0 items-center gap-1 text-sm text-text-secondary">
          Adults:
          <input
            className="w-full min-w-8 font-semibold text-text-primary"
            type="number"
            required
            min={1}
            max={20}
            value={Number.isFinite(adultCount) ? adultCount : ""}
            onChange={(event) => setAdultCount(parseInt(event.target.value))}
          />
        </label>
        <label className="flex min-w-0 items-center gap-1 text-sm text-text-secondary">
          Children:
          <input
            className="w-full min-w-8 font-semibold text-text-primary"
            type="number"
            required
            min={0}
            max={20}
            value={Number.isFinite(childCount) ? childCount : ""}
            onChange={(event) => setChildCount(parseInt(event.target.value))}
          />
        </label>
      </div>
      <div>
        <DatePicker
          selected={checkIn}
          onChange={(date: Date | null) => {
            if (!date) return;
            setCheckIn(date);
            if (localDate(date) >= localDate(checkOut)) setCheckOut(fromDay(nextNight(localDate(date))));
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
          minDate={fromDay(nextNight(localDate(checkIn)))}
          maxDate={fromDay(nextNight(localDate(maxDate)))}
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
