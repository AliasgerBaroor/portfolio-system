
import type { ReactNode } from "react";

export interface DataTableColumn<T> {
    id: string;
    header: string;
    accessor?: (row: T) => ReactNode;
    cell?: (row: T) => ReactNode;
    width?: string;
    align?: "left" | "center" | "right";
    headerClassName?: string;
    cellClassName?: string;

    maxItems?: number;
    getItems?: (row: T) => ReactNode[];
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    getRowId: (row: T) => string;

    loading?: boolean;
    error?: string | null;
    emptyTitle?: string;
    emptyDescription?: string;

    onRetry?: () => void;
    rowActions?: (row: T) => ReactNode;

    className?: string;
    minWidth?: string;

    bordered?: boolean;
    shadow?: boolean;
}

export function DataTable<T>({
    columns,
    data,
    getRowId,
    loading = false,
    error,
    emptyTitle = "No records found",
    emptyDescription = "There is no data to display.",
    onRetry,
    rowActions,
    className = "",
    minWidth = "850px",
    bordered = true,
    shadow = true,
}: DataTableProps<T>) {
    const hasActions = Boolean(rowActions);

    const renderEmptyState = (
        title: string,
        description: string,
        action?: ReactNode
    ) => (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-[#221E15]">
                {title}
            </h3>

            <p className="mt-1 text-sm text-[#77736C]">
                {description}
            </p>

            {action}
        </div>
    );

    return (
        <div
            className={`
        overflow-hidden rounded-[20px] bg-white
        ${bordered ? "border-[3px] border-[#221E15]" : ""}
        ${shadow ? "shadow-[0_7px_0_#221E15]" : ""}
        ${className}
    `}
        >
            {loading ? (
                renderEmptyState(
                    "Loading...",
                    "Please wait while we retrieve your data."
                )
            ) : error ? (
                renderEmptyState(
                    "Unable to load data",
                    error,
                    onRetry ? (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="mt-4 rounded-full border-2 border-[#221E15] px-4 py-2 text-sm font-semibold hover:bg-[#F3EEE2]"
                        >
                            Retry
                        </button>
                    ) : undefined
                )
            ) : data.length === 0 ? (
                renderEmptyState(emptyTitle, emptyDescription)
            ) : (
                <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left"
                                    style={{ minWidth }}
>
                        <thead>
                            <tr className="border-b-2 border-[#DED7C8]">
                                {columns.map((column) => (
                                    <th
                                        key={column.id}
                                        scope="col"
                                        style={{
                                            width: column.width,
                                        }}
                                        className={`px-5 py-5 text-xs font-bold uppercase tracking-[0.1em] text-[#77736C] ${column.align === "right"
                                            ? "text-right"
                                            : column.align === "center"
                                                ? "text-center"
                                                : "text-left"
                                            } ${column.headerClassName ?? ""}`}
                                    >
                                        {column.header}
                                    </th>
                                ))}

                                {hasActions && (
                                    <th
                                        scope="col"
                                        className="px-5 py-5 text-right text-xs font-bold uppercase tracking-[0.1em] text-[#77736C]"
                                    >
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>

                        <tbody>
                            {data.map((row) => (
                                <tr
                                    key={getRowId(row)}
                                    className="border-b border-[#DED7C8] last:border-b-0 hover:bg-[#FAF8F3]"
                                >
                                    {columns.map((column) => {
                                        const items = column.getItems?.(row);
                                        const maxItems = column.maxItems;

                                        const shouldLimit =
                                            items !== undefined &&
                                            maxItems !== undefined &&
                                            items.length > maxItems;

                                        return (
                                            <td
                                                key={column.id}
                                                className={`px-5 py-4 text-sm text-[#221E15] ${column.align === "right"
                                                        ? "text-right"
                                                        : column.align === "center"
                                                            ? "text-center"
                                                            : "text-left"
                                                    } ${column.cellClassName ?? ""}`}
                                            >
                                                {items !== undefined ? (
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-4">
                                                        {(maxItems !== undefined
                                                            ? items.slice(0, maxItems)
                                                            : items
                                                        ).map((item, index) => (
                                                            <span key={index}>{item}</span>
                                                        ))}

                                                        {maxItems !== undefined && items.length > maxItems && (
                                                            <span className="rounded-full bg-[#F3EEE2] px-2 py-1 text-xs font-semibold text-[#77736C]">
                                                                + {items.length - maxItems} more
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : column.cell ? (
                                                    column.cell(row)
                                                ) : column.accessor ? (
                                                    column.accessor(row)
                                                ) : null}
                                            </td>
                                        );
                                    })}

                                    {hasActions && (
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                {rowActions?.(row)}
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
