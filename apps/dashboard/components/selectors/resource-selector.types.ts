export interface ResourceSelectorOption {
    id: string;
    label: string;
    description?: string;
    disabled?: boolean;
}

export interface ResourceSelectorAction {
    label: string;
    onSelect: () => void;
}

export interface ResourceSelectorProps {
    label: string;
    heading: string;

    options: ResourceSelectorOption[];
    value: string | null;
    onValueChange: (value: string) => void;

    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;

    emptyMessage?: string;

    action?: ResourceSelectorAction;
}