import apiClient from "./apiClient";

const dashboardApi = {

    async getDashboard() {

        const response =
            await apiClient.get(
                "/dashboard"
            );

        return response.data;
    },

    async getMonthlyAnalytics() {

        const response =
            await apiClient.get(
                "/dashboard/analytics/monthly"
            );

        return response.data;
    },

    async getRiskDistribution() {

        const response =
            await apiClient.get(
                "/dashboard/analytics/risk"
            );

        return response.data;
    }

};

export default dashboardApi;