import { RicosViewer, quickStartViewerPlugins } from "@wix/ricos";
import "@wix/ricos/css/all-plugins-viewer.css";
import { optimizeRicosImages } from "@/lib/ricos-images";

const plugins = quickStartViewerPlugins();

type Props = {
  content: unknown;
  baseUrl: string;
};

export function WixRichContent({ content, baseUrl }: Props) {
  const optimizedContent = optimizeRicosImages(content);

  return (
    <RicosViewer
      content={optimizedContent as Parameters<typeof RicosViewer>[0]["content"]}
      plugins={plugins}
      baseUrl={baseUrl}
      environment="liveSite"
      theme={{
        typography: { fontFamily: '"Manrope", "Segoe UI", sans-serif' },
        customStyles: {
          h2: { fontFamily: '"DM Sans", "Helvetica Neue", sans-serif' },
          h3: { fontFamily: '"DM Sans", "Helvetica Neue", sans-serif' },
        },
      }}
    />
  );
}
