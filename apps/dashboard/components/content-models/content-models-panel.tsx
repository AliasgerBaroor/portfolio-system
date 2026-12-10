"use client";

import { DataTable } from "@workspace/ui/components/data-table";
import { Button } from "@workspace/ui/components/button";

import type { ContentModel } from "@/types/content-model.types";

import { getContentModelsColumns } from "./content-model.columns";

interface ContentModelsPanelProps {
    contentModels: ContentModel[];
    loading: boolean;
    error: boolean;
    onRetry: () => void;
    onSelect: (contentModel: ContentModel) => void;
}

export default function ContentModelsPanel({
    contentModels,
    loading,
    error,
    onRetry,
    onSelect,
}: ContentModelsPanelProps) {
    const columns = getContentModelsColumns();

    return (
        <section className="relative w-full">
            <div className="min-h-[220px] rounded-[20px] border-3 border-[#221E15] bg-white py-4 shadow-[0_7px_0_#221E15]">
                {loading ? (
                    <div className="flex min-h-[180px] items-center justify-center">
                        <div className="flex items-center gap-3 text-sm text-[#77736C]">
                            <span className="size-4 animate-spin rounded-full border-2 border-[#DED7C8] border-t-[#221E15]" />
                            Loading content models...
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3">
                        <p className="text-sm text-[#77736C]">
                            Unable to load content models.
                        </p>

                        <Button
                            size="sm"
                            variant="outline"
                            onClick={onRetry}
                        >
                            Retry
                        </Button>
                    </div>
                ) : (
                    <DataTable
                        columns={columns}
                        data={contentModels}
                        getRowId={(model) => model.id}
                        emptyTitle="No content models yet"
                        emptyDescription="Create a content model to define the structure of your content."
                        bordered={false}
                        shadow={false}
                        rowActions={(model) => (
                            <button
                                type="button"
                                onClick={() => onSelect(model)}
                                className="rounded-full border-2 border-[#221E15] px-4 py-1.5 text-sm font-semibold text-[#221E15] transition-colors hover:bg-[#F3EEE2]"
                            >
                                Manage
                            </button>
                        )}
                    />
                )}
            </div>
        </section>
    );
}