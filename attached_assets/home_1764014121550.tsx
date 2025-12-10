import SearchInterface from "@/components/SearchInterface";
import SystemStatus from "@/components/SystemStatus";
import BrandedLayout from "@/components/BrandedLayout";

export default function Home() {
  return (
    <BrandedLayout>
      <SearchInterface />
      
      {/* System Status */}
      <div className="mt-12">
        <SystemStatus />
      </div>
    </BrandedLayout>
  );
}
