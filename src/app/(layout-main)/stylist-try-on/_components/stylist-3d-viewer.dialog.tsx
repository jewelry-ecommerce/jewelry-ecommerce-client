"use client";

import DialogComponent from "@/components/dialog/dialog.component";
import dynamic from "next/dynamic";

const ProductGlbViewer = dynamic(() => import("./product-glb-viewer.component"), {
  ssr: false,
  loading: () => null,
});

type Stylist3dViewerDialogProps = {
  open: boolean;
  onClose: () => void;
  productName: string;
  modelUrl?: string | null;
};

const Stylist3dViewerDialog = ({ open, onClose, productName, modelUrl }: Stylist3dViewerDialogProps) => (
  <DialogComponent
    open={open}
    onClose={onClose}
    title={`Xem 3D · ${productName}`}
    maxWidth="sm"
    nodeContent={open ? <ProductGlbViewer modelUrl={modelUrl} productName={productName} /> : null}
  />
);

export default Stylist3dViewerDialog;
