import { Card, CardAction, CardDescription, CardHeader } from "@/components/ui/card";
import CountAnimation from "@/components/ui/custom/count-animation";
import { Badge } from "@/components/ui/badge";

export default function SuccessfulRedemptionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardDescription>Successful Redemptions</CardDescription>
        <CardAction>
          <Badge variant="success">+18.5%</Badge>
        </CardAction>
        <div className="font-display text-3xl">
          <CountAnimation number={1758} />
        </div>
        <div className="text-muted-foreground text-sm">More than last month</div>
      </CardHeader>
    </Card>
  );
}
