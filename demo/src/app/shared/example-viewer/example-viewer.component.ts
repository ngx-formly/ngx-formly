import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  ViewChild,
  ViewContainerRef,
  ComponentRef,
  OnChanges,
  isSignal,
  Type,
} from '@angular/core';
import { CopierService } from '../copier/copier.service';
import JSONFormatter from 'json-formatter-js';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { getExampleFiles } from './utils';

import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { StackblitzButtonComponent } from '../stackblitz/stackblitz-button';
import { MatTabGroup, MatTab } from '@angular/material/tabs';

export interface ExampleType {
  title: string;
  description: string;
  component: Type<{ model?: unknown; fields?: FormlyFieldConfig[] }>;
  deps?: string[];
  debug: boolean;
  /** Set to `false` to hide the StackBlitz button. */
  stackblitz?: boolean;
  files: { file: string; filecontent: string }[];
}

@Component({
  selector: 'formly-example-viewer',
  templateUrl: './example-viewer.component.html',
  styleUrls: ['./example-viewer.component.scss'],
  imports: [MatIconButton, MatTooltip, MatIcon, FormlyForm, StackblitzButtonComponent, MatTabGroup, MatTab],
})
export class ExampleViewerComponent implements OnInit, OnChanges, OnDestroy {
  @Input() type: string;
  @Input() exampleData: ExampleType;
  @Input() set debugFields(fields: FormlyFieldConfig[]) {
    if (fields) {
      this._debugFields = JSON.parse(JSON.stringify(fields));
    }
  }

  exampleFiles: { file: string; content: string }[] = [];
  _debugFields: FormlyFieldConfig[];
  _prevModel: string;

  @ViewChild('demo', { read: ViewContainerRef, static: true }) demoRef!: ViewContainerRef;
  demoComponentRef: ComponentRef<InstanceType<ExampleType['component']>>;

  /** Whether the source for the example is being displayed. */
  showSource = false;
  showDebug = false;

  constructor(private copier: CopierService) {}

  renderModel(modelPreview: HTMLElement) {
    const value = this.demoComponentRef.instance.model;
    const modelValue = isSignal(value) ? value() : value;
    const model = JSON.stringify(modelValue);
    if (this._prevModel !== model || !modelPreview.hasChildNodes()) {
      this._prevModel = model;
      const formatter = new JSONFormatter(modelValue, 5, { hoverPreviewEnabled: true });
      modelPreview.innerHTML = '';
      modelPreview.appendChild(formatter.render());
    }
  }

  get debugModel() {
    return this.demoComponentRef.instance.fields[0];
  }

  ngOnInit() {
    this.demoComponentRef = this.demoRef.createComponent(this.exampleData.component);
  }

  ngOnChanges() {
    if (this.exampleData) {
      this.exampleFiles = getExampleFiles(this.type, this.exampleData).exampleFiles;
    }
  }

  ngOnDestroy() {
    if (this.demoComponentRef) {
      this.demoComponentRef.destroy();
    }
  }

  toggleSourceView() {
    this.showSource = !this.showSource;
  }

  copySource(content: HTMLElement) {
    this.copier.copyText(content.innerText);
  }

  toggleDebugView() {
    this.showDebug = !this.showDebug;
  }
}
