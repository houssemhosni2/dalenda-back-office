import { Card, CardAction, CardDescription, CardHeader } from "@/components/ui/card";
import CountAnimation from "@/components/ui/custom/count-animation";
import { Badge } from "@/components/ui/badge";

export default function ExpiredCodesCard() {
  return (
    <Card>
      <CardHeader>
        <CardDescription>Expired Codes</CardDescription>
        <CardAction>
          <Badge variant="destructive">3</Badge>
        </CardAction>
        <div className="font-display text-3xl">
          <CountAnimation number={3} />
        </div>
        <div className="text-muted-foreground text-sm">Codes past expiry date</div>
      </CardHeader>
    </Card>
  );
}
