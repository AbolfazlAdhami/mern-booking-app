import type { StarRatingFilterProps } from "@/types/styles";

const StarRatingFilter = ({ selectStars, onChange }: StarRatingFilterProps) => {
  return (
    <div className="border-b border-border pb-5">
      <h4 className="text-md font-semibold mb-2">Property Rating:</h4>
      {["5", "4", "3", "2", "1"].map((star) => (
        <label key={star} className="flex items-center space-x-2">
          <input type="checkbox" className="rounded accent-primary" value={star} checked={selectStars.includes(star)} onChange={onChange} />
          <span>{star} Stars</span>
        </label>
      ))}
    </div>
  );
};

export default StarRatingFilter;
