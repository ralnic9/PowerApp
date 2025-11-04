import React from 'react';
import { Box, Accordion, AccordionSummary, AccordionDetails, Typography } from '@mui/material';
import { ExpandMore, Category } from '@mui/icons-material';
import LocationCard from './LocationCard';
import { LocationWithDetails } from '../../services/api';

interface LocationsGridProps {
  groupedLocations: { [category: string]: LocationWithDetails[] };
  viewMode: 'grid' | 'list';
  selectedLocations: number[];
  onLocationClick: (location: LocationWithDetails) => void;
  onLocationEdit: (location: LocationWithDetails) => void;
  onLocationRent: (location: LocationWithDetails) => void;
  onLocationReserve: (location: LocationWithDetails) => void;
  onLocationDelete: (location: LocationWithDetails) => void;
  onToggleSelection: (id: number) => void;
}

const LocationsGrid: React.FC<LocationsGridProps> = React.memo(({
  groupedLocations,
  viewMode,
  selectedLocations,
  onLocationClick,
  onLocationEdit,
  onLocationRent,
  onLocationReserve,
  onLocationDelete,
  onToggleSelection,
}) => {
  return (
    <>
      {Object.keys(groupedLocations).map((category) => (
        <Accordion
          key={category}
          defaultExpanded
          sx={{
            mb: 2,
            borderRadius: 3,
            '&:before': { display: 'none' },
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(20px)',
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMore />}
            sx={{
              borderRadius: 3,
              '&:hover': {
                background: 'rgba(102, 126, 234, 0.05)',
              },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Category sx={{ color: 'primary.main' }} />
              <Typography variant="h6" fontWeight="bold">
                {category} ({groupedLocations[category].length})
              </Typography>
            </Box>
          </AccordionSummary>
          
          <AccordionDetails sx={{ p: 0 }}>
            {viewMode === 'grid' ? (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    md: 'repeat(3, 1fr)',
                    xl: 'repeat(4, 1fr)',
                  },
                  gap: 3,
                  p: 3,
                }}
              >
                {groupedLocations[category].map((location) => (
                        <LocationCard
                          key={location.id}
                          location={location}
                          onClick={() => onLocationClick(location)}
                          onEdit={() => onLocationEdit(location)}
                          onRent={() => onLocationRent(location)}
                          onReserve={() => onLocationReserve(location)}
                          onDelete={() => onLocationDelete(location)}
                          isSelected={selectedLocations.includes(location.id)}
                          onToggleSelect={() => onToggleSelection(location.id)}
                        />
                ))}
              </Box>
            ) : (
              <Box sx={{ p: 2 }}>
                {/* List view implementation */}
                {groupedLocations[category].map((location) => (
                  <Box key={location.id} sx={{ mb: 1, p: 2, borderRadius: 2, backgroundColor: 'background.paper' }}>
                    <Typography variant="h6">{location.nume}</Typography>
                    <Typography variant="body2" color="text.secondary">{location.adresa}</Typography>
                  </Box>
                ))}
              </Box>
            )}
          </AccordionDetails>
        </Accordion>
      ))}
    </>
  );
});

LocationsGrid.displayName = 'LocationsGrid';

export default LocationsGrid;
