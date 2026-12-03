"use client";

import { Box, Typography } from "@mui/material";
import { useEffect, useRef } from "react";
import type { Object3D } from "three";
import { TYPOGRAPHY_STYLES } from "@/utils/constants/typography.constant";
import { AI_UI } from "@/components/ai/ai-ui.tokens";

type ProductGlbViewerProps = {
  modelUrl?: string | null;
  productName: string;
};

/** Pilot: load GLB nếu có URL; không có thì torus kim loại demo (không tốn CDN). */
const ProductGlbViewer = ({ modelUrl, productName }: ProductGlbViewerProps) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const three = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      if (disposed || !hostRef.current) return;

      const width = host.clientWidth || 360;
      const height = Math.max(320, Math.round(width * 0.9));
      const scene = new three.Scene();
      scene.background = new three.Color(0xf4f6f5);

      const camera = new three.PerspectiveCamera(42, width / height, 0.01, 100);
      camera.position.set(0.35, 0.28, 0.55);

      const renderer = new three.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = three.SRGBColorSpace;
      host.replaceChildren(renderer.domElement);

      scene.add(new three.AmbientLight(0xffffff, 0.85));
      const key = new three.DirectionalLight(0xffffff, 1.15);
      key.position.set(2, 3, 2);
      scene.add(key);
      const fill = new three.DirectionalLight(0xddeeff, 0.45);
      fill.position.set(-2, 1, -1);
      scene.add(fill);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.target.set(0, 0, 0);

      const root = new three.Group();
      scene.add(root);

      const fitCamera = (object: Object3D) => {
        const box = new three.Box3().setFromObject(object);
        const size = box.getSize(new three.Vector3());
        const center = box.getCenter(new three.Vector3());
        const maxSide = Math.max(size.x, size.y, size.z, 0.08);
        object.position.sub(center);
        camera.position.set(maxSide * 1.6, maxSide * 1.1, maxSide * 2.1);
        controls.target.set(0, 0, 0);
        controls.update();
      };

      // Chỉ load GLB đúng SP — không fallback torus (tránh lệch nhẫn/lắc / A≠B).
      let frame = 0;
      const onResize = () => {
        if (!hostRef.current) return;
        const nextW = hostRef.current.clientWidth || width;
        const nextH = Math.max(320, Math.round(nextW * 0.9));
        camera.aspect = nextW / nextH;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, nextH);
      };

      cleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        controls.dispose();
        renderer.dispose();
        host.replaceChildren();
      };

      if (!modelUrl) {
        host.replaceChildren();
        const err = document.createElement("p");
        err.textContent = "Sản phẩm này chưa có model 3D.";
        err.style.cssText = "padding:16px;color:#667085;font:14px/1.4 sans-serif";
        host.appendChild(err);
        return;
      }

      try {
        const gltf = await new GLTFLoader().loadAsync(modelUrl);
        if (disposed) return;
        root.add(gltf.scene);
        fitCamera(root);
      } catch {
        if (!disposed) {
          host.replaceChildren();
          const err = document.createElement("p");
          err.textContent = "Không tải được model 3D của sản phẩm này.";
          err.style.cssText = "padding:16px;color:#667085;font:14px/1.4 sans-serif";
          host.appendChild(err);
        }
        return;
      }

      const tick = () => {
        frame = requestAnimationFrame(tick);
        controls.update();
        renderer.render(scene, camera);
      };
      tick();
      window.addEventListener("resize", onResize);
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [modelUrl]);

  return (
    <Box sx={{ width: "100%" }}>
      <Box
        ref={hostRef}
        sx={{
          width: "100%",
          minHeight: 320,
          borderRadius: "8px",
          overflow: "hidden",
          border: `1px solid ${AI_UI.border}`,
          background: AI_UI.surfaceMuted,
        }}
        aria-label={`Xem 3D ${productName}`}
      />
      <Typography sx={{ ...TYPOGRAPHY_STYLES.sm.regular, color: AI_UI.muted, mt: 1 }}>
        Kéo để xoay · lăn chuột để phóng to — model 3D đúng sản phẩm đang gợi ý.
      </Typography>
    </Box>
  );
};

export default ProductGlbViewer;
