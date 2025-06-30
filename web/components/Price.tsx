import { formatSmallNumber } from "@/lib/numbers";

export function Price({ value }: { value: number }) {
  const { prefix, subscript, suffix } = formatSmallNumber(value);

  return (
    <span>
      {prefix}
      {subscript && (
        <sub className="text-[75%] ml-[2px] mr-[3px]">{subscript}</sub>
      )}
      {suffix}
    </span>
  );
}
