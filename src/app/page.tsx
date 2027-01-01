import Hero from "@/components/Hero";
import BattleFeed from "@/containers/BattleFeed";
import YourWeek from "@/containers/YourWeek";

export default function Home() {
  return (
    <>
      <Hero />
      <YourWeek />
      <BattleFeed />
    </>
  );
}
