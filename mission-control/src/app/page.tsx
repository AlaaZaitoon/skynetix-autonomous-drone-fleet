import { MissionNavbar } from "@/components/nav/MissionNavbar";
import { AirspaceRadarMap } from "@/components/hub/AirspaceRadarMap";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F0]">
      <MissionNavbar />
      <AirspaceRadarMap />
    </div>
  );
}
