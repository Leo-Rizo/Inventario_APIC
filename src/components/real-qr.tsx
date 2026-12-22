"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export const QR_PREFIX = "APIC:";

// Devuelve el código ID APIC a partir de lo escaneado o escrito: acepta "APIC:CODIGO" o "CODIGO".
export function codeFromQr(value: string): string {
  const trimmed = value.trim();
  return (trimmed.toUpperCase().startsWith(QR_PREFIX) ? trimmed.slice(QR_PREFIX.length) : trimmed).trim();
}

// QR informativo: se genera en el navegador y nunca bloquea operaciones.
export default function ProductQr({ code }: { code: string }) {
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`${QR_PREFIX}${code}`, { margin: 1, width: 220, errorCorrectionLevel: "M" })
      .then((url) => { if (active) setSrc(url); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [code]);

  if (failed) return <p role="status">No se pudo generar el código QR. El producto sigue disponible por su código.</p>;
  if (!src) return <p role="status">Generando código QR...</p>;
  return (
    <figure className="real-qr">
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el navegador */}
      <img src={src} alt={`Código QR ${code}`} width={220} height={220} />
      <figcaption>{code}</figcaption>
    </figure>
  );
}
