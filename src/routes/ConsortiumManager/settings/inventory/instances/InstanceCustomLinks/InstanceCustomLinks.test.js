import userEvent from '@folio/jest-config-stripes/testing-library/user-event';
import { render, screen, waitFor } from '@folio/jest-config-stripes/testing-library/react';
import { Paneset } from '@folio/stripes/components';

import { ConsortiaControlledVocabularyWrapper } from 'helpers';
import { wrapConsortiaControlledVocabularyDescribe } from 'helpers/wrapConsortiaControlledVocabularyDescribe';

import { INSTANCE_CUSTOM_LINKS_API } from '../../../../../../constants';
import { useCentralTenantSettingsCount } from '../../../../../../hooks/consortiumManager';
import { InstanceCustomLinks } from './InstanceCustomLinks';

const wrapper = ({ children }) => {
  return (
    <ConsortiaControlledVocabularyWrapper>
      <Paneset>
        {children}
      </Paneset>
    </ConsortiaControlledVocabularyWrapper>
  );
};

const renderInstanceCustomLinks = (props = {}) => render(
  <InstanceCustomLinks
    {...props}
  />,
  { wrapper },
);

const entries = [
  {
    id: 'f2f56a6e-1d5e-4d8a-880f-d739cbf061ec',
    name: 'opac',
    linkText: 'Our OPAC',
    link: 'https://opac.example.org/{{UUID}}',
    show: true,
    source: 'local',
    metadata: {
      createdDate: '2023-06-26T13:23:52.330+00:00',
      createdByUserId: '557dbab7-f610-43f1-85b4-c1f9db077959',
      updatedDate: '2023-06-26T13:23:52.330+00:00',
      updatedByUserId: '557dbab7-f610-43f1-85b4-c1f9db077959',
    },
  },
  {
    id: 'a2538962-41d0-4142-8146-4d0c471e7766',
    name: 'reviews',
    linkText: 'External Reviews',
    link: 'https://reviews.example.org/view/{{HRID}}',
    show: false,
    source: 'consortium',
    metadata: {
      createdDate: '2023-06-26T13:23:52.234+00:00',
      createdByUserId: '557dbab7-f610-43f1-85b4-c1f9db077959',
      updatedDate: '2023-06-26T13:23:52.234+00:00',
      updatedByUserId: '557dbab7-f610-43f1-85b4-c1f9db077959',
    },
  },
];

wrapConsortiaControlledVocabularyDescribe({ entries })('InstanceCustomLinks', ({ mutations }) => {
  const refetchCount = jest.fn(() => Promise.resolve());

  beforeEach(() => {
    refetchCount.mockClear();
    useCentralTenantSettingsCount.mockClear().mockReturnValue({
      count: entries.length,
      isFetching: false,
      refetch: refetchCount,
    });
  });

  it('should render controlled vocabulary list with instance custom links', () => {
    renderInstanceCustomLinks();

    entries.forEach(({ name }) => {
      expect(screen.getByText(name)).toBeInTheDocument();
    });
  });

  it('should render the show field as checked checkbox for links that are shown, unchecked for links that are hidden', async () => {
    renderInstanceCustomLinks();

    const checkboxes = await screen.findAllByTestId('formatter-column-show');

    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();
  });

  it('should request the count of central tenant instance custom links', () => {
    renderInstanceCustomLinks();

    expect(useCentralTenantSettingsCount).toHaveBeenCalledWith(INSTANCE_CUSTOM_LINKS_API);
  });

  it('should not allow creating a new link when the central tenant limit is reached', () => {
    useCentralTenantSettingsCount.mockReturnValue({ count: 10, isFetching: false });

    renderInstanceCustomLinks();

    expect(screen.queryByText('stripes-core.button.new')).not.toBeInTheDocument();
  });

  it('should validate required fields', async () => {
    renderInstanceCustomLinks();

    await userEvent.click(screen.getByText('stripes-core.button.new'));
    await userEvent.click(screen.getByText('stripes-core.button.save'));

    expect(screen.getByText('stripes-core.label.missingRequiredField')).toBeInTheDocument();
    expect(screen.getByText('stripes-acq-components.validation.customLink.linkTextRequired')).toBeInTheDocument();
    expect(screen.getByText('stripes-acq-components.validation.customLink.linkRequired')).toBeInTheDocument();
  });

  it('should not allow creating a new link while the count is loading', () => {
    useCentralTenantSettingsCount.mockReturnValue({ count: 0, isLoading: true });

    renderInstanceCustomLinks();

    expect(screen.queryByText('stripes-core.button.new')).not.toBeInTheDocument();
  });

  it('should refetch the central tenant count after a link is deleted', async () => {
    mutations.deleteEntry.mockResolvedValueOnce({});
    renderInstanceCustomLinks();

    await userEvent.click(screen.getAllByLabelText('stripes-components.deleteThisItem')[0]);
    await userEvent.click(await screen.findByText('stripes-core.button.delete'));

    await waitFor(() => expect(mutations.deleteEntry).toHaveBeenCalled());
    await waitFor(() => expect(refetchCount).toHaveBeenCalled());
  });
});
