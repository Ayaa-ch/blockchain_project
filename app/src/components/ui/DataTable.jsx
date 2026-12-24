import { cn } from '../../lib/cn.js';
import { Skeleton } from './Skeleton.jsx';

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };

/**
 * Tableau de données accessible, responsive (défilement horizontal) avec squelette de chargement.
 *
 * @param {{
 *   columns: Array<{key: string, header: React.ReactNode, render?: (row: any, index: number) => React.ReactNode, align?: 'left'|'center'|'right', className?: string, headerClassName?: string}>,
 *   rows: Array<any>,
 *   rowKey?: (row: any, index: number) => string|number,
 *   isLoading?: boolean,
 *   skeletonRows?: number,
 *   empty?: React.ReactNode,
 *   caption?: string,
 *   className?: string,
 *   minWidth?: string
 * }} props
 */
export function DataTable({
  columns,
  rows = [],
  rowKey = (row, index) => row?.id ?? row?.distributionId ?? index,
  isLoading = false,
  skeletonRows = 4,
  empty = 'Aucune donnée à afficher.',
  caption,
  className,
  minWidth = 'min-w-[680px]',
}) {
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <div className={cn('overflow-hidden rounded-3xl border border-line/60 bg-raised shadow-soft', className)}>
      <div className="overflow-x-auto">
        <table className={cn('w-full border-collapse text-sm', minWidth)}>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr className="bg-subtle/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-4 py-3 text-2xs font-semibold uppercase tracking-[0.12em] text-ink-subtle',
                    ALIGN[column.align] || ALIGN.left,
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: skeletonRows }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} className="border-t border-line/60">
                    {columns.map((column, columnIndex) => (
                      <td key={column.key} className="px-4 py-3.5">
                        <Skeleton
                          className={cn(
                            'h-4',
                            columnIndex === 0 ? 'w-32 max-w-full' : 'ml-auto w-20 max-w-full',
                            (ALIGN[column.align] || 'left') === 'left' && columnIndex > 0 && 'ml-0',
                          )}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : null}

            {!isLoading && safeRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center">
                  {empty}
                </td>
              </tr>
            ) : null}

            {!isLoading
              ? safeRows.map((row, index) => (
                  <tr
                    key={rowKey(row, index)}
                    className="border-t border-line/60 transition-colors duration-150 hover:bg-subtle/40"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-4 py-3.5 align-middle text-ink',
                          ALIGN[column.align] || ALIGN.left,
                          column.className,
                        )}
                      >
                        {column.render ? column.render(row, index) : row[column.key]}
                      </td>
                    ))}
                  </tr>
                ))
              : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
