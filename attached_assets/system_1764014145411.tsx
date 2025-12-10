import SystemStatus from "@/components/SystemStatus";
import BrandedLayout from "@/components/BrandedLayout";

export default function System() {
  return (
    <BrandedLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">System Status</h1>
        <p className="text-muted-foreground">
          Monitor system health, database statistics, and performance metrics
        </p>
      </div>
      
      <SystemStatus />
    </BrandedLayout>
  );
}
