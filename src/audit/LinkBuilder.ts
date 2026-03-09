import * as path from 'path';
import { URI } from 'vscode-uri';

export interface FileLocation {
  absolutePath: string;
  relativePath: string;
  lineNumber: number;
  columnNumber?: number;
}

export interface GeneratedLinks {
  vscode: string;
  file: string;
  relative: string;
}

export class LinkBuilder {
  private reportDir: string;
  private platform: NodeJS.Platform;

  constructor(reportDir: string) {
    this.reportDir = reportDir;
    this.platform = process.platform;
  }

  buildLinks(location: FileLocation): GeneratedLinks {
    return {
      vscode: this.buildVSCodeLink(location),
      file: this.buildFileLink(location),
      relative: this.buildRelativeLink(location),
    };
  }

  buildVSCodeLink(location: FileLocation): string {
    const normalizedPath = this.normalizePath(location.absolutePath);
    const uri = URI.file(normalizedPath);
    
    let uriString = uri.toString();
    
    if (location.columnNumber !== undefined) {
      uriString += `:${location.lineNumber}:${location.columnNumber}`;
    } else {
      uriString += `:${location.lineNumber}`;
    }
    
    return uriString;
  }

  buildFileLink(location: FileLocation): string {
    const normalizedPath = this.normalizePath(location.absolutePath);
    const encodedPath = this.encodePathComponents(normalizedPath);
    
    const fileUri = this.platform === 'win32'
      ? `file:///${encodedPath.replace(/\\/g, '/')}`
      : `file://${encodedPath}`;
    
    return `${fileUri}#L${location.lineNumber}`;
  }

  buildRelativeLink(location: FileLocation): string {
    const relativePath = path.relative(this.reportDir, location.absolutePath);
    const normalizedPath = relativePath.replace(/\\/g, '/');
    const encodedPath = this.encodePathComponents(normalizedPath);
    
    return `${encodedPath}#L${location.lineNumber}`;
  }

  private normalizePath(filePath: string): string {
    if (this.platform === 'win32') {
      return filePath.replace(/\\/g, '/');
    }
    return filePath;
  }

  private encodePathComponents(filePath: string): string {
    const parts = filePath.split('/');
    const encoded = parts.map(part => {
      if (part === '' || part === '.' || part === '..') {
        return part;
      }
      return encodeURIComponent(part)
        .replace(/%2F/g, '/')
        .replace(/%5C/g, '\\');
    });
    
    return encoded.join('/');
  }

  static formatForDisplay(links: GeneratedLinks): string {
    return `**快速跳转**:
- [在 VS Code 中打开](${links.vscode})
- [在系统中打开](${links.file})
- [相对路径](${links.relative})`;
  }

  static escapeMarkdownPath(filePath: string): string {
    return filePath
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }
}
