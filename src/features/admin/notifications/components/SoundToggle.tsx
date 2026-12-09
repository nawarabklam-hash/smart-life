"use client";

import { Volume2, VolumeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/admin/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/ui/tooltip";
import { setSoundOn, useSoundOn } from "../sound";

/** The icon next to the bell that turns the new-order sound on or off (SRS §6.3). */
export function SoundToggle() {
  const t = useTranslations("Notifications");
  const on = useSoundOn();
  const label = on ? t("soundOn") : t("soundOff");

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-pressed={on}
            onClick={() => setSoundOn(!on)}
            className={on ? "text-foreground" : "text-muted-foreground"}
          />
        }
      >
        {on ? <Volume2 aria-hidden /> : <VolumeOff aria-hidden />}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
