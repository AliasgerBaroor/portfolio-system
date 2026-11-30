import { Input } from "@workspace/ui/components/input";
import type { ComponentProps } from "react";

export function AuthInput(props: ComponentProps<typeof Input>) {
    return <Input {...props} />;
}
