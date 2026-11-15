import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TuiButton, TuiCheckbox, TuiExpand, TuiIcon, TuiInput, TuiLoader, TuiNotification } from '@taiga-ui/core';
import { TuiAccordion, TuiBadge, TuiSwitch } from '@taiga-ui/kit';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../shared/services/theme.service';

interface CodeExample {
  id: string;
  label: string;
  code: string;
};

type ButtonExample = CodeExample & {
  appearance: string;
  size: 'xs' | 's' | 'm' | 'l';
  disabled?: boolean;
  iconStart?: string;
  iconEnd?: string;
};

type BadgeExample = CodeExample & {
  appearance: string;
  size: 's' | 'm' | 'l' | 'xl';
  iconStart?: string;
};

@Component({
  selector: 'app-ui-kit',
  standalone: true,
  imports: [
    FormsModule,
    NgTemplateOutlet,
    TuiButton,
    TuiCheckbox,
    TuiExpand,
    TuiIcon,
    TuiInput,
    TuiLoader,
    TuiNotification,
    TuiAccordion,
    TuiBadge,
    TuiSwitch,
    RouterLink
],
  templateUrl: './ui-kit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiKitComponent {
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);

  readonly darkMode = signal(
    this.document.documentElement.classList.contains('dark')
  );

  readonly loading = signal(false);
  readonly copiedCode = signal<string | null>(null);

  readonly selected = signal<Record<string, string>>({
    buttons: 'primary',
    icons: 'settings',
    badges: 'positive',
    inputs: 'text',
    controls: 'checkbox',
    accordion: 'basic',
    loaders: 'm',
    notifications: 'positive',
  });

  name = '';
  email = '';
  search = '';
  checked = true;
  enabled = false;

  readonly sections = [
    { id: 'colors', label: 'Colors' },
    { id: 'typography', label: 'Typography' },
    { id: 'buttons', label: 'Buttons' },
    { id: 'icons', label: 'Icons' },
    { id: 'badges', label: 'Badges' },
    { id: 'inputs', label: 'Inputs' },
    { id: 'controls', label: 'Controls' },
    { id: 'accordion', label: 'Accordion' },
    { id: 'loaders', label: 'Loaders' },
    { id: 'notifications', label: 'Notifications' },
  ];

  readonly colors = [
    { name: 'Background', variable: '--color-bg' },
    { name: 'Background secondary', variable: '--color-bg-secondary' },
    { name: 'Background accent', variable: '--color-bg-accent' },
    { name: 'Surface', variable: '--color-surface' },
    { name: 'Surface secondary', variable: '--color-surface-secondary' },
    { name: 'Accent', variable: '--color-accent' },
    { name: 'Accent soft', variable: '--color-accent-soft' },
    { name: 'Accent light', variable: '--color-accent-light' },
    { name: 'Text', variable: '--color-text' },
    { name: 'Text secondary', variable: '--color-text-secondary' },
    { name: 'Success', variable: '--color-success' },
    { name: 'Warning', variable: '--color-warning' },
    { name: 'Error', variable: '--color-error' },
    { name: 'Info', variable: '--color-info' },
  ];

  readonly buttons: ButtonExample[] = [
    {
      id: 'primary',
      label: 'Primary',
      appearance: 'primary',
      size: 'm',
      code: '<button tuiButton appearance="primary" type="button">Primary</button>',
    },
    {
      id: 'accent',
      label: 'Accent',
      appearance: 'accent',
      size: 'm',
      code: '<button tuiButton appearance="accent" type="button">Accent</button>',
    },
    {
      id: 'secondary',
      label: 'Secondary',
      appearance: 'secondary',
      size: 'm',
      code: '<button tuiButton appearance="secondary" type="button">Secondary</button>',
    },
    {
      id: 'flat',
      label: 'Flat',
      appearance: 'flat',
      size: 'm',
      code: '<button tuiButton appearance="flat" type="button">Flat</button>',
    },
    {
      id: 'outline',
      label: 'Outline',
      appearance: 'outline',
      size: 'm',
      code: '<button tuiButton appearance="outline" type="button">Outline</button>',
    },
    {
      id: 'negative',
      label: 'Negative',
      appearance: 'negative',
      size: 'm',
      code: '<button tuiButton appearance="negative" type="button">Negative</button>',
    },
    {
      id: 'xs',
      label: 'Extra small',
      appearance: 'primary',
      size: 'xs',
      code: '<button tuiButton size="xs" type="button">Extra small</button>',
    },
    {
      id: 's',
      label: 'Small',
      appearance: 'primary',
      size: 's',
      code: '<button tuiButton size="s" type="button">Small</button>',
    },
    {
      id: 'm',
      label: 'Medium',
      appearance: 'primary',
      size: 'm',
      code: '<button tuiButton size="m" type="button">Medium</button>',
    },
    {
      id: 'l',
      label: 'Large',
      appearance: 'primary',
      size: 'l',
      code: '<button tuiButton size="l" type="button">Large</button>',
    },
    {
      id: 'disabled',
      label: 'Disabled',
      appearance: 'primary',
      size: 'm',
      disabled: true,
      code: '<button tuiButton disabled type="button">Disabled</button>',
    },
    {
      id: 'icon-start',
      label: 'Ajouter',
      appearance: 'primary',
      size: 'm',
      iconStart: '@tui.plus',
      code: '<button tuiButton iconStart="@tui.plus" type="button">Ajouter</button>',
    },
    {
      id: 'icon-end',
      label: 'Continuer',
      appearance: 'outline',
      size: 'm',
      iconEnd: '@tui.arrow-right',
      code: '<button tuiButton appearance="outline" iconEnd="@tui.arrow-right" type="button">Continuer</button>',
    },
  ];

  readonly icons: CodeExample[] = [
    { id: 'house', label: 'House', code: '<tui-icon icon="@tui.house" />' },
    { id: 'user', label: 'User', code: '<tui-icon icon="@tui.user" />' },
    { id: 'search', label: 'Search', code: '<tui-icon icon="@tui.search" />' },
    { id: 'settings', label: 'Settings', code: '<tui-icon icon="@tui.settings" />' },
    { id: 'plus', label: 'Plus', code: '<tui-icon icon="@tui.plus" />' },
    { id: 'pencil', label: 'Pencil', code: '<tui-icon icon="@tui.pencil" />' },
    { id: 'trash-2', label: 'Trash', code: '<tui-icon icon="@tui.trash-2" />' },
    { id: 'check', label: 'Check', code: '<tui-icon icon="@tui.check" />' },
    { id: 'x', label: 'Close', code: '<tui-icon icon="@tui.x" />' },
    { id: 'calendar', label: 'Calendar', code: '<tui-icon icon="@tui.calendar" />' },
    { id: 'code', label: 'Code', code: '<tui-icon icon="@tui.code" />' },
    { id: 'play', label: 'Play', code: '<tui-icon icon="@tui.play" />' },
    { id: 'pause', label: 'Pause', code: '<tui-icon icon="@tui.pause" />' },
    { id: 'download', label: 'Download', code: '<tui-icon icon="@tui.download" />' },
    { id: 'upload', label: 'Upload', code: '<tui-icon icon="@tui.upload" />' },
    { id: 'info', label: 'Info', code: '<tui-icon icon="@tui.info" />' },
    { id: 'triangle-alert', label: 'Warning', code: '<tui-icon icon="@tui.triangle-alert" />' },
    { id: 'arrow-right', label: 'Arrow', code: '<tui-icon icon="@tui.arrow-right" />' },
  ];

  readonly badges: BadgeExample[] = [
    {
      id: 'primary', label: 'Primary', appearance: 'primary', size: 'm',
      code: '<span tuiBadge appearance="primary">Primary</span>',
    },
    {
      id: 'accent', label: 'Accent', appearance: 'accent', size: 'm',
      code: '<span tuiBadge appearance="accent">Accent</span>',
    },
    {
      id: 'positive', label: 'Success', appearance: 'positive', size: 'm',
      code: '<span tuiBadge appearance="positive">Success</span>',
    },
    {
      id: 'negative', label: 'Error', appearance: 'negative', size: 'm',
      code: '<span tuiBadge appearance="negative">Error</span>',
    },
    {
      id: 'warning', label: 'Warning', appearance: 'warning', size: 'm',
      code: '<span tuiBadge appearance="warning">Warning</span>',
    },
    {
      id: 'neutral', label: 'Neutral', appearance: 'neutral', size: 'm',
      code: '<span tuiBadge appearance="neutral">Neutral</span>',
    },
    {
      id: 'info', label: 'Info', appearance: 'info', size: 'm',
      code: '<span tuiBadge appearance="info">Info</span>',
    },
    {
      id: 'size-s', label: 'Small', appearance: 'accent', size: 's',
      code: '<span tuiBadge appearance="accent" size="s">Small</span>',
    },
    {
      id: 'size-l', label: 'Large', appearance: 'accent', size: 'l',
      code: '<span tuiBadge appearance="accent" size="l">Large</span>',
    },
    {
      id: 'size-xl', label: 'Extra large', appearance: 'accent', size: 'xl',
      code: '<span tuiBadge appearance="accent" size="xl">Extra large</span>',
    },
    {
      id: 'icon', label: 'Terminé', appearance: 'positive', size: 'm',
      iconStart: '@tui.check',
      code: '<span tuiBadge appearance="positive" iconStart="@tui.check">Terminé</span>',
    },
  ];

  readonly examples: Record<string, CodeExample[]> = {
    inputs: [
      {
        id: 'text',
        label: 'Text input',
        code: `<tui-textfield>
  <label tuiLabel>Nom du projet</label>
  <input tuiInput [(ngModel)]="name" />
</tui-textfield>`,
      },
      {
        id: 'email',
        label: 'Email input',
        code: `<tui-textfield>
  <label tuiLabel>Email</label>
  <input tuiInput type="email" [(ngModel)]="email" />
</tui-textfield>`,
      },
      {
        id: 'search',
        label: 'Search input',
        code: `<tui-textfield iconStart="@tui.search">
  <input tuiInput [(ngModel)]="search" placeholder="Rechercher..." />
</tui-textfield>`,
      },
      {
        id: 'disabled',
        label: 'Disabled input',
        code: `<tui-textfield>
  <label tuiLabel>Désactivé</label>
  <input tuiInput disabled />
</tui-textfield>`,
      },
    ],
    controls: [
      {
        id: 'checkbox',
        label: 'Checkbox',
        code: `<label class="flex items-center gap-3">
  <input tuiCheckbox type="checkbox" [(ngModel)]="checked" />
  <span>Activer les notifications</span>
</label>`,
      },
      {
        id: 'disabled',
        label: 'Disabled checkbox',
        code: `<label class="flex items-center gap-3">
  <input tuiCheckbox type="checkbox" disabled />
  <span>Option indisponible</span>
</label>`,
      },
      {
        id: 'switch',
        label: 'Switch',
        code: `<label class="flex items-center gap-3">
  <input tuiSwitch type="checkbox" [(ngModel)]="enabled" />
  <span>Simulation automatique</span>
</label>`,
      },
    ],
    accordion: [
      {
        id: 'basic',
        label: 'Basic accordion',
        code: `<tui-accordion>
  <button tuiAccordion type="button">
    Informations
  </button>
  <tui-expand>
    Contenu de l'accordéon
  </tui-expand>
</tui-accordion>`,
      },
      {
        id: 'multiple',
        label: 'Multiple items',
        code: `<tui-accordion>
  <button tuiAccordion type="button">Première section</button>
  <tui-expand>Premier contenu</tui-expand>

  <button tuiAccordion type="button">Deuxième section</button>
  <tui-expand>Deuxième contenu</tui-expand>
</tui-accordion>`,
      },
    ],
    loaders: [
      ...(['s', 'm', 'l', 'xl'] as const).map(size => ({
        id: size,
        label: `Size ${size}`,
        code: `<tui-loader size="${size}" />`,
      })),
    ],
    notifications: [
      {
        id: 'positive',
        label: 'Success',
        code: `<div tuiNotification appearance="positive">
  Opération réussie.
</div>`,
      },
      {
        id: 'negative',
        label: 'Error',
        code: `<div tuiNotification appearance="negative">
  Une erreur est survenue.
</div>`,
      },
      {
        id: 'warning',
        label: 'Warning',
        code: `<div tuiNotification appearance="warning">
  Certains paramètres sont manquants.
</div>`,
      },
      {
        id: 'info',
        label: 'Info',
        code: `<div tuiNotification appearance="info">
  Votre projet a été sauvegardé.
</div>`,
      },
    ],
  };

  selectExample(section: string, id: string): void {
    this.selected.update(current => ({
      ...current,
      [section]: id,
    }));
  }

  isSelected(section: string, id: string): boolean {
    return this.selected()[section] === id;
  }

  getExample(section: string): CodeExample | undefined {
    const items: CodeExample[] =
      section === 'buttons' ? this.buttons :
      section === 'icons' ? this.icons :
      section === 'badges' ? this.badges :
      this.examples[section] ?? [];

    return items.find(item => item.id === this.selected()[section]);
  }

  toggleDarkMode(): void {
    const dark = !this.darkMode();
    this.darkMode.set(dark);

    this.document.documentElement.classList.toggle('dark', dark);
    this.document.documentElement.setAttribute(
      'tuiTheme',
      dark ? 'dark' : 'light'
    );
  }

  scrollTo(id: string): void {
    this.document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  toggleLoading(): void {
    this.loading.update(value => !value);
  }

  async copyCode(code: string): Promise<void> {
    try {
      const clipboard = this.document.defaultView?.navigator.clipboard;

      if (!clipboard) {
        return;
      }

      await clipboard.writeText(code);
      this.copiedCode.set(code);
    } catch (error) {
      console.error('Impossible de copier le code', error);
    }
  }
}
