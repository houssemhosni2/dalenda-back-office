import { Card, CardAction, CardDescription, CardHeader } from "@/components/ui/card";
import CountAnimation from "@/components/ui/custom/count-animation";
import { Badge } from "@/components/ui/badge";

export default function TotalRedemptionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardDescription>Total Redemptions</CardDescription>
        <CardAction>
          <Badge variant="success">+12.7%</Badge>
        </CardAction>
        <div className="font-display text-3xl">
          <CountAnimation number={4328} />
        </div>
        <div className="text-muted-foreground text-sm">All time code usage</div>
      </CardHeader>
    </Card>
  );
}
