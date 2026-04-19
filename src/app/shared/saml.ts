export interface SamlProfile {
  nameId: string;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  issuedAt: string;
  issuer: string;
  rawXml: string;
}

const ATTRIBUTE_NAMES: Record<keyof Pick<SamlProfile, 'email' | 'firstName' | 'lastName' | 'username'>, string[]> = {
  email: ['email', 'Email', 'urn:oid:1.2.840.113549.1.9.1'],
  firstName: ['firstName', 'FirstName', 'givenName', 'urn:oid:2.5.4.42'],
  lastName: ['lastName', 'LastName', 'surname', 'sn', 'urn:oid:2.5.4.4'],
  username: ['username', 'UserName', 'uid', 'preferred_username'],
};

export function samlLoginUrl(relayState = '/saml/acs'): string {
  const url = new URL('http://localhost:8080/realms/saml-demo/protocol/saml/clients/angular-saml');
  url.searchParams.set('RelayState', relayState);
  return url.toString();
}

export function decodeSamlResponse(value: string): SamlProfile {
  const xml = atob(value);
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  const parserError = document.querySelector('parsererror');

  if (parserError) {
    throw new Error('The SAML response could not be parsed as XML.');
  }

  const getFirstText = (localName: string) =>
    document.getElementsByTagNameNS('*', localName).item(0)?.textContent?.trim() ?? '';
  const getFirstElement = (localName: string) => document.getElementsByTagNameNS('*', localName).item(0);
  const getAttribute = (names: string[]) => {
    for (const name of names) {
      const value = Array.from(document.getElementsByTagNameNS('*', 'Attribute')).find((attribute) => {
        const attributeName = attribute.getAttribute('Name') ?? '';
        const friendlyName = attribute.getAttribute('FriendlyName') ?? '';
        return attributeName === name || friendlyName === name;
      })?.getElementsByTagNameNS('*', 'AttributeValue').item(0)?.textContent?.trim();

      if (value) {
        return value;
      }
    }

    return '';
  };

  return {
    nameId: getFirstText('NameID'),
    email: getAttribute(ATTRIBUTE_NAMES.email),
    firstName: getAttribute(ATTRIBUTE_NAMES.firstName),
    lastName: getAttribute(ATTRIBUTE_NAMES.lastName),
    username: getAttribute(ATTRIBUTE_NAMES.username),
    issuedAt: getFirstElement('Assertion')?.getAttribute('IssueInstant') ?? '',
    issuer: getFirstText('Issuer'),
    rawXml: formatXml(xml),
  };
}

function formatXml(xml: string): string {
  const parsed = new XMLSerializer().serializeToString(new DOMParser().parseFromString(xml, 'application/xml'));
  return parsed
    .replace(/></g, '>\n<')
    .split('\n')
    .reduce((lines: string[], line) => {
      const trimmed = line.trim();
      const lastIndent = lines.at(-1)?.match(/^\s*/)?.[0].length ?? 0;
      const indent = trimmed.startsWith('</') ? Math.max(lastIndent - 2, 0) : lastIndent;
      lines.push(`${' '.repeat(indent)}${trimmed}`);
      return lines;
    }, [])
    .join('\n');
}
