// Button — Kind (primary / secondary / ghost / danger) × Size (sm / md) × State
// (default / hover / pressed / focus / disabled). Focus adds a focus/ring outline. Properties: Label (text), Show icon (boolean), Icon (swap).
// Danger uses status/critical — never finance/sell, so Sell never reads as destructive.

import { Kit, color, density, space, configureFrame, setSize } from "../../../../foundry/plugin/core/helpers";
import {
  ComponentSetSpec, Props, combos, ensureInstance, ensureText, prune, tintIcon, reference, ensureFocusRing, defineProp,
  variantAxes,
} from "../../../../foundry/plugin/core/ensure";
import type { IconIndex } from "../../../../foundry/plugin/library/icons";
import { describe } from "../../../../definitions/docRegistry";
import { propertyDef } from "../../../../definitions/components";

interface Look {
  fill?: string;
  stroke?: string;
  text: string;
}

const DISABLED_SOLID: Look = { fill: "surface/disabled", text: "text/disabled" };

const LOOKS: Record<string, Record<string, Look>> = {
  primary: {
    default: { fill: "accent/default", text: "text/inverse" },
    hover: { fill: "accent/hover", text: "text/inverse" },
    pressed: { fill: "accent/pressed", text: "text/inverse" },
    disabled: DISABLED_SOLID,
  },
  secondary: {
    default: { fill: "surface/panel", stroke: "border/strong", text: "text/primary" },
    hover: { fill: "surface/hover", stroke: "border/strong", text: "text/primary" },
    pressed: { fill: "surface/pressed", stroke: "border/strong", text: "text/primary" },
    disabled: { fill: "surface/disabled", stroke: "border/default", text: "text/disabled" },
  },
  ghost: {
    default: { text: "text/primary" },
    hover: { fill: "surface/hover", text: "text/primary" },
    pressed: { fill: "surface/pressed", text: "text/primary" },
    disabled: { text: "text/disabled" },
  },
  danger: {
    default: { fill: "status/critical", text: "text/inverse" },
    hover: { fill: "status/critical-hover", text: "text/inverse" },
    pressed: { fill: "status/critical-pressed", text: "text/inverse" },
    disabled: DISABLED_SOLID,
  },
};

export function buttonSpec(kit: Kit, icons: IconIndex): ComponentSetSpec {
  const defaultIcon = icons.get(propertyDef("Controls/Button", "Icon").default as string)!;
  return {
    name: "Controls/Button",
    description: describe("Controls/Button"),
    variants: combos(variantAxes("Controls/Button")),
    columnProp: "State",

    async build(comp: ComponentNode, p: Props) {
      // Focus keeps the default look and adds the focus ring.
      const look = LOOKS[p.Kind][p.State === "focus" ? "default" : p.State];
      const md = p.Size === "md";
      configureFrame(comp, {
        direction: "HORIZONTAL",
        align: "CENTER",
        justify: "CENTER",
        gap: density(kit, "control/gap"),
        padding: { x: density(kit, md ? "control/padding-x" : "control/padding-x-sm") },
        height: density(kit, md ? "control/height" : "control/height-sm"),
        radius: space(kit, "radius/sm"),
        fill: look.fill ? color(kit, look.fill) : undefined,
        stroke: look.stroke ? color(kit, look.stroke) : undefined,
      });
      const icon = await ensureInstance(comp, "Icon", defaultIcon, 0);
      setSize(icon, density(kit, "icon/size"), density(kit, "icon/size"));
      tintIcon(icon, color(kit, look.text));
      if (!icon.componentPropertyReferences?.visible) icon.visible = false;
      const label = await ensureText(kit, comp, "Label", "Button", md ? "Body-strong" : "Label", look.text, 1);
      const ring = ensureFocusRing(kit, comp, p.State === "focus", space(kit, "radius/sm"));
      prune(comp, ring ? [icon, label, ring] : [icon, label]);
    },

    wire(set: ComponentSetNode, variants: ComponentNode[]) {
      const labelKey = defineProp(set, "Label");
      const showKey = defineProp(set, "Show icon");
      const iconKey = defineProp(set, "Icon", {
        defaultId: defaultIcon.id,
        preferredValues: [...icons.values()].map((c) => ({ type: "COMPONENT" as const, key: c.key })),
      });
      for (const comp of variants) {
        reference(comp, "Label", "characters", labelKey);
        reference(comp, "Icon", "visible", showKey);
        reference(comp, "Icon", "mainComponent", iconKey);
      }
    },
  };
}
