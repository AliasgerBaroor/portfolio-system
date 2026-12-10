"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";

import { EnvironmentSelect } from "@/features/assets/components/environment-select";
import { AssetFilters } from "@/features/assets/components/asset-filters";
import { useAssetsPage } from "@/features/assets/hooks/use-assets-page";

import PageHeader from "@/components/layouts/page-header";
import { Dropzone } from "@/components/upload/dropzone";
import { Input } from "@workspace/ui/components/input";
import { Button } from "@workspace/ui/components/button";

import { useWorkspace } from "@/contexts/workspace-context";
import UploadFilesDialog from "@/components/dialog/upload-files-dialog";

import { AssetGrid } from "@/features/assets/components/asset-grid";
import { AssetDetailsDialog } from "@/features/assets/components/asset-details-dialog";

const assetTypeOptions = [
    { id: "image", label: "Images" },
    { id: "video", label: "Videos" },
    { id: "document", label: "Documents" },
    { id: "audio", label: "Audio" },
];

const assetStatusOptions = [
    { id: "ready", label: "Ready" },
    { id: "processing", label: "Processing" },
    { id: "failed", label: "Failed" },
];

function AssetsPage() {
    const { applicationId, workspaceId } = useParams<{
        applicationId: string;
        workspaceId: string;
    }>();

    const { activeWorkspace, applications, applicationsLoading } =
        useWorkspace();

    const [environmentId, setEnvironmentId] = useState<string | null>(null);
    const [assetType, setAssetType] = useState("all");
    const [assetStatus, setAssetStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
    
    const application = applications.find(
        (item) =>
            item.id === applicationId &&
            item.workspaceId === workspaceId
    );

    const {
        assets,
        pagination,
        loading,
        error,
        uploadAsset,
        uploading,
    } = useAssetsPage({ applicationId, environmentId });

    const [selectedAsset, setSelectedAsset] = useState<
        (typeof assets)[number] | null
    >(null);

    const filteredAssets = useMemo(() => {
        return assets.filter((asset) => {
            const matchesSearch = asset.originalFilename
                .toLowerCase()
                .includes(search.toLowerCase());

            const mimeType = asset.mimeType.toLowerCase();

            const matchesType =
                assetType === "all" ||
                (assetType === "image" && mimeType.startsWith("image/")) ||
                (assetType === "video" && mimeType.startsWith("video/")) ||
                (assetType === "audio" && mimeType.startsWith("audio/")) ||
                (assetType === "document" &&
                    !mimeType.startsWith("image/") &&
                    !mimeType.startsWith("video/") &&
                    !mimeType.startsWith("audio/"));

            const matchesStatus =
                assetStatus === "all" ||
                asset.status.toLowerCase() === assetStatus;

            return matchesSearch && matchesType && matchesStatus;
        });
    }, [assets, search, assetType, assetStatus]);

    async function handleFilesSelected(files: File[]) {
        if (!environmentId || !applicationId) return;

        try {
            await Promise.all(
                files.map((file) =>
                    uploadAsset({
                        applicationId,
                        environmentId,
                        file,
                        category: file.type.startsWith("image/")
                            ? "IMAGE"
                            : "FILE",
                    })
                )
            );
        } catch (error) {
            console.error("Asset upload failed:", error);
        }
    }

    if (applicationsLoading) {
        return <div>Loading application...</div>;
    }

    if (!application) {
        return <div>Application not found.</div>;
    }

    return (
        <div className="min-w-0 flex flex-col gap-6">
            <PageHeader
                breadcrumbs={[
                    {
                        label: activeWorkspace?.name ?? "Workspace",
                        href: `/workspaces/${workspaceId}`,
                    },
                    {
                        label: "Applications",
                        href: `/workspaces/${workspaceId}/applications`,
                    },
                    {
                        label: application.name,
                        href: `/workspaces/${workspaceId}/applications/${applicationId}`,
                    },
                    { label: "Assets" },
                ]}
                title="Assets"
                description="Images and files stored for this environment."
                actions={
                    <>
                        <EnvironmentSelect
                            value={environmentId}
                            onValueChange={setEnvironmentId}
                        />
                        <Button
                            size="sm"
                            onClick={() => setUploadDialogOpen(true)}
                            disabled={!environmentId}
                        >
                            Upload files
                        </Button>
                    </>
                }
            />

            <div className="flex items-center gap-4">
                <Input
                    placeholder="Search files..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />

                <AssetFilters
                    type={assetType}
                    status={assetStatus}
                    typeOptions={assetTypeOptions}
                    statusOptions={assetStatusOptions}
                    onTypeChange={setAssetType}
                    onStatusChange={setAssetStatus}
                />
            </div>

            <Dropzone
                title={uploading ? "Uploading files..." : "Drop files here"}
                description="or choose files to upload to Production"
                onFilesSelected={handleFilesSelected}
                disabled={!environmentId || uploading}
            />

            {error ? (
                <div className="rounded-xl border-2 border-[#E84D37] bg-[#FCE7E3] p-5 text-sm text-[#E84D37]">
                    Failed to load assets. Please try again.
                </div>
            ) : (
                <AssetGrid
                    assets={filteredAssets}
                    loading={loading}
                    onAssetClick={setSelectedAsset}
                />
            )}

            {selectedAsset && (
                <AssetDetailsDialog
                    asset={selectedAsset}
                    onClose={() => setSelectedAsset(null)}
                />
            )}

            {uploadDialogOpen && environmentId && (
                <UploadFilesDialog
                    workspaceId={workspaceId}
                    applicationId={applicationId}
                    applicationName={application.name}
                    environmentId={environmentId}
                    onClose={() => setUploadDialogOpen(false)}
                />
            )}
        </div>
    );
}

export default AssetsPage;