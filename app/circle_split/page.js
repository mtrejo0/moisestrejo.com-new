export const metadata = {
  title: "Circle Split | Moises Trejo",
  description:
    "Hit the highlighted arc and the ball splits in two. At 500 balls the circle pops.",
};

export default function CircleSplitPage() {
  return (
    <div className="flex h-[calc(100vh-4.5rem)] w-full flex-col bg-[#070914]">
      <iframe
        src="https://mtrejo0.github.io/p5/circle-split/"
        title="Circle Split"
        className="h-full w-full border-0"
        allow="autoplay"
      />
    </div>
  );
}
