import { Button, ButtonGroup, Tooltip } from '@mui/material';
import { Download, FileJson, Printer } from 'lucide-react';

type ExportToolbarProps = {
  onExportJson: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
};

const ExportToolbar = ({
  onExportJson,
  onExportCsv,
  onExportPdf,
}: ExportToolbarProps) => {
  return (
    <ButtonGroup variant="outlined" aria-label="Results export toolbar">
      <Tooltip title="Export to PDF/Print">
        <Button
          startIcon={<Printer size={18} />}
          onClick={onExportPdf}
          className="rounded-full font-bold border-outline-variant hover:bg-surface-container-low"
        >
          Print Report
        </Button>
      </Tooltip>
      <Tooltip title="Download JSON Data">
        <Button
          startIcon={<FileJson size={18} />}
          onClick={onExportJson}
          className="font-bold border-outline-variant hover:bg-surface-container-low"
        >
          JSON Export
        </Button>
      </Tooltip>
      <Tooltip title="Download CSV Summary">
        <Button
          startIcon={<Download size={18} />}
          onClick={onExportCsv}
          className="rounded-full font-bold border-outline-variant hover:bg-surface-container-low"
        >
          CSV Export
        </Button>
      </Tooltip>
    </ButtonGroup>
  );
};

export default ExportToolbar;
