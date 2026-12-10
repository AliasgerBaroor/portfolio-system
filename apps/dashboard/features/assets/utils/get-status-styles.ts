export function getStatusStyles(status: string) {
    switch (status) {
        case "READY":
            return "border-[#278A45] bg-[#E2F4E7] text-[#278A45]";

        case "UPLOADING":
            return "border-[#C78B20] bg-[#FFF1D1] text-[#9A650A]";

        case "FAILED":
            return "border-[#E84D37] bg-[#FCE7E3] text-[#E84D37]";

        case "ACTIVE":
            return "border-[#278A45] bg-[#E2F4E7] text-[#278A45]";
        
        case "ARCHIVED":
                return "border-[#FFB801] bg-[#FFB80130] text-[#FFB801]";
                
        case "DRAFT":
            return "border-[#C78B20] bg-[#FFF1D1] text-[#9A650A]";

        case "DISABLED":
            return "border-[#E84D37] bg-[#FCE7E3] text-[#E84D37]";

        default:
            return "border-[#77736C] bg-[#F0EFEC] text-[#77736C]";
    }
}