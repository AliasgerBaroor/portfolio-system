import { ContentPanel } from "@workspace/ui/components/content-panel";

interface EmptyStateProps {
    title: string;
    description?: string;
    children?: React.ReactNode;
}

export function EmptyState(props: EmptyStateProps) {
    return <ContentPanel {...props} />;
}