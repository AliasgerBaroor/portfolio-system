import { Button } from "@workspace/ui/components/button";
import type { ComponentProps } from "react";

export function AuthButton(props: ComponentProps<typeof Button>) {
    return <Button {...props} />;
}
