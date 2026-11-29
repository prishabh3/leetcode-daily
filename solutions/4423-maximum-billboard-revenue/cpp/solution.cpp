#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <vector>

namespace highway_advertising_optimization {

    struct PlacementConfiguration {
        std::vector<int> city_positions;
        std::vector<int> base_revenues;
        std::int64_t minimum_spacing;
        std::int64_t digital_multiplier;
    };

    class BillboardRevenuePlanner {
    private:
        const PlacementConfiguration& configuration;

        [[nodiscard]] std::vector<std::int64_t> compute_prefix_normal_revenues() const {
            std::ptrdiff_t total_cities = static_cast<std::ptrdiff_t>(configuration.city_positions.size());
            std::vector<std::int64_t> prefix_optimal_revenues(static_cast<std::size_t>(total_cities), 0);
            std::ptrdiff_t previous_compatible_index = -1;

            for (std::ptrdiff_t current_index = 0; current_index < total_cities; ++current_index) {
                std::int64_t current_location = configuration.city_positions[static_cast<std::size_t>(current_index)];
                while (previous_compatible_index + 1 < current_index &&
                       current_location - configuration.city_positions[static_cast<std::size_t>(previous_compatible_index + 1)] >=
                           configuration.minimum_spacing) {
                    ++previous_compatible_index;
                }

                std::int64_t prior_revenue = (previous_compatible_index >= 0)
                    ? prefix_optimal_revenues[static_cast<std::size_t>(previous_compatible_index)]
                    : 0;
                std::int64_t revenue_if_placed =
                    static_cast<std::int64_t>(configuration.base_revenues[static_cast<std::size_t>(current_index)]) +
                    prior_revenue;
                std::int64_t revenue_if_skipped = (current_index > 0)
                    ? prefix_optimal_revenues[static_cast<std::size_t>(current_index - 1)]
                    : 0;

                prefix_optimal_revenues[static_cast<std::size_t>(current_index)] =
                    std::max(revenue_if_skipped, revenue_if_placed);
            }

            return prefix_optimal_revenues;
        }

        [[nodiscard]] std::vector<std::int64_t> compute_suffix_normal_revenues() const {
            std::ptrdiff_t total_cities = static_cast<std::ptrdiff_t>(configuration.city_positions.size());
            std::vector<std::int64_t> suffix_optimal_revenues(static_cast<std::size_t>(total_cities), 0);
            std::ptrdiff_t next_compatible_index = total_cities;

            for (std::ptrdiff_t current_index = total_cities - 1; current_index >= 0; --current_index) {
                std::int64_t current_location = configuration.city_positions[static_cast<std::size_t>(current_index)];
                while (next_compatible_index - 1 > current_index &&
                       configuration.city_positions[static_cast<std::size_t>(next_compatible_index - 1)] - current_location >=
                           configuration.minimum_spacing) {
                    --next_compatible_index;
                }

                std::int64_t subsequent_revenue = (next_compatible_index < total_cities)
                    ? suffix_optimal_revenues[static_cast<std::size_t>(next_compatible_index)]
                    : 0;
                std::int64_t revenue_if_placed =
                    static_cast<std::int64_t>(configuration.base_revenues[static_cast<std::size_t>(current_index)]) +
                    subsequent_revenue;
                std::int64_t revenue_if_skipped = (current_index + 1 < total_cities)
                    ? suffix_optimal_revenues[static_cast<std::size_t>(current_index + 1)]
                    : 0;

                suffix_optimal_revenues[static_cast<std::size_t>(current_index)] =
                    std::max(revenue_if_skipped, revenue_if_placed);
            }

            return suffix_optimal_revenues;
        }

    public:
        explicit BillboardRevenuePlanner(const PlacementConfiguration& input_configuration) noexcept
            : configuration(input_configuration) {}

        [[nodiscard]] std::int64_t compute_maximum_total_revenue() const {
            std::ptrdiff_t total_cities = static_cast<std::ptrdiff_t>(configuration.city_positions.size());
            if (total_cities == 0) {
                return 0;
            }

            std::vector<std::int64_t> prefix_optimal_revenues = compute_prefix_normal_revenues();
            std::vector<std::int64_t> suffix_optimal_revenues = compute_suffix_normal_revenues();

            std::int64_t best_total_revenue = prefix_optimal_revenues.back();
            std::int64_t digital_required_spacing = configuration.minimum_spacing * 2;
            std::ptrdiff_t left_compatible_index = -1;
            std::ptrdiff_t right_compatible_index = 0;

            for (std::ptrdiff_t digital_city_index = 0; digital_city_index < total_cities; ++digital_city_index) {
                std::int64_t current_location = configuration.city_positions[static_cast<std::size_t>(digital_city_index)];

                while (left_compatible_index + 1 < digital_city_index &&
                       current_location - configuration.city_positions[static_cast<std::size_t>(left_compatible_index + 1)] >=
                           digital_required_spacing) {
                    ++left_compatible_index;
                }

                while (right_compatible_index < total_cities &&
                       configuration.city_positions[static_cast<std::size_t>(right_compatible_index)] - current_location <
                           digital_required_spacing) {
                    ++right_compatible_index;
                }

                std::int64_t left_side_revenue = (left_compatible_index >= 0)
                    ? prefix_optimal_revenues[static_cast<std::size_t>(left_compatible_index)]
                    : 0;
                std::int64_t right_side_revenue = (right_compatible_index < total_cities)
                    ? suffix_optimal_revenues[static_cast<std::size_t>(right_compatible_index)]
                    : 0;
                std::int64_t digital_billboard_revenue =
                    static_cast<std::int64_t>(configuration.base_revenues[static_cast<std::size_t>(digital_city_index)]) *
                    configuration.digital_multiplier;

                std::int64_t candidate_total_revenue =
                    left_side_revenue + digital_billboard_revenue + right_side_revenue;
                best_total_revenue = std::max(best_total_revenue, candidate_total_revenue);
            }

            return best_total_revenue;
        }
    };

}

class Solution {
public:
    long long maxRevenue(std::vector<int>& positions, std::vector<int>& revenue, int gap, int boost) {
        highway_advertising_optimization::PlacementConfiguration daromeluni{
            positions,
            revenue,
            static_cast<std::int64_t>(gap),
            static_cast<std::int64_t>(boost)
        };
        highway_advertising_optimization::BillboardRevenuePlanner revenue_planner(daromeluni);
        return static_cast<long long>(revenue_planner.compute_maximum_total_revenue());
    }
};