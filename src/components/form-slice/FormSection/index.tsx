/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { debounce } from 'rambdax';
import {
  type ComponentProps,
  createContext,
  type PropsWithChildren,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { FORM_ROWS } from '@/components/form/rows';

const SectionDepthCtx = createContext<number>(0);

const SectionDepthProvider = SectionDepthCtx.Provider;

// `form-section` class is for the table of contents
const tocSelector = 'form-section';
const tocValue = 'data-label';
const tocDepth = 'data-depth';

const FormTOCCtx = createContext<{
  refreshTOC: () => void;
}>({
  refreshTOC: () => {},
});

export type FormSectionProps = Omit<ComponentProps<'fieldset'>, 'form'> & {
  legend?: ReactNode;
  extra?: ReactNode;
};

const LegendGroup = ({
  legend,
  extra,
}: {
  legend: ReactNode;
  extra?: ReactNode;
}) => {
  if (!legend && !extra) {
    return null;
  }
  return (
    <legend className="px-2 text-sm font-medium">
      <span className="flex items-center gap-2">
        {legend}
        {extra}
      </span>
    </legend>
  );
};

export const FormSection = (props: FormSectionProps) => {
  const { className, legend, extra, children, ...restProps } = props;
  const parentDepth = useContext(SectionDepthCtx);
  const { refreshTOC } = useContext(FormTOCCtx);
  const depth = parentDepth + 1;
  const label = typeof legend === 'string' ? legend : '';

  // refresh the TOC when the children change, and again on unmount: a section
  // that disappears must also drop out of the TOC
  useEffect(() => {
    refreshTOC();
    return refreshTOC;
  }, [children, refreshTOC]);

  return (
    <SectionDepthProvider value={depth}>
      <fieldset
        className={[
          tocSelector,
          FORM_ROWS,
          'my-4 min-w-0 scroll-mt-[calc(var(--app-header-height,60px)+20px)] rounded-md border border-border p-4',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...restProps}
        {...{ [tocValue]: label, [tocDepth]: depth }}
      >
        <LegendGroup legend={legend} extra={extra} />
        {children}
      </fieldset>
    </SectionDepthProvider>
  );
};

type TocItem = { el: HTMLElement; label: string; depth: number };

const scanSections = (root: HTMLElement): TocItem[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`.${tocSelector}`))
    .map((el) => ({
      el,
      label: el.getAttribute(tocValue) ?? '',
      depth: Number(el.getAttribute(tocDepth)),
    }))
    .filter((item) => item.label);

const sameItems = (a: TocItem[], b: TocItem[]) =>
  a.length === b.length &&
  a.every(
    (item, i) =>
      item.el === b[i].el &&
      item.label === b[i].label &&
      item.depth === b[i].depth
  );

const TOC = ({ items }: { items: TocItem[] }) => {
  const { t } = useTranslation();
  const [active, setActive] = useState<HTMLElement | null>(null);

  // The active entry is the first section that is on screen, in page order.
  useEffect(() => {
    const visible = new Set<HTMLElement>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target as HTMLElement);
          else visible.delete(entry.target as HTMLElement);
        }
        setActive(items.find((item) => visible.has(item.el))?.el ?? null);
      },
      { rootMargin: '-80px 0px -60% 0px' }
    );
    items.forEach((item) => observer.observe(item.el));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav
      aria-label={t('a11y.tableOfContents')}
      className="sticky top-[calc(var(--app-header-height,60px)+20px)] mt-2.5 w-[200px] shrink-0"
    >
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {items.map((item) => (
          <li key={item.label + item.depth} className="m-0">
            <button
              type="button"
              aria-current={item.el === active ? 'location' : undefined}
              style={{ paddingInlineStart: 8 + (item.depth - 1) * 20 }}
              className="w-full cursor-pointer rounded-sm border-0 bg-transparent py-1 pr-2 text-left text-sm text-foreground hover:bg-accent aria-[current=location]:bg-secondary aria-[current=location]:text-primary-text"
              onClick={() =>
                item.el.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                  inline: 'end',
                })
              }
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export type FormTOCBoxProps = PropsWithChildren;

export const FormTOCBox = (props: FormTOCBoxProps) => {
  const { children } = props;
  const contentRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<TocItem[]>([]);
  // One stable debounced function, so that every call shares one timer. The
  // result only replaces the state when the sections changed, so that a
  // refresh that finds nothing new does not render again.
  const refreshTOC = useMemo(() => {
    const run = debounce(() => {
      if (!contentRef.current) return;
      const next = scanSections(contentRef.current);
      setItems((prev) => (sameItems(prev, next) ? prev : next));
    }, 200);
    return () => run(undefined);
  }, []);

  return (
    <div className="relative flex items-start gap-[30px] pe-[10%]">
      <TOC items={items} />
      <div ref={contentRef} className="w-[80%]">
        <FormTOCCtx.Provider value={{ refreshTOC }}>
          {children}
        </FormTOCCtx.Provider>
      </div>
    </div>
  );
};
