import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import CountAnimation from "@/components/ui/custom/count-animation";

export default function TotalCodesCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Codes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="font-display text-3xl">
          <CountAnimation number={12} />
        </div>
        <Progress value={60} />
        <div className="text-muted-foreground text-sm">4 of 12 codes nearing max usage</div>
      </CardContent>
    </Card>
  );
}
