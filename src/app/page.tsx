import Hero from "@/components/Hero";
import BattleFeed from "@/containers/BattleFeed";
import BookmarkedPlayers from "@/containers/BookmarkedPlayers";

export default function Home() {
  return (
    <>
      <Hero />
      <BookmarkedPlayers />
      <BattleFeed />
    </>
  );
}
